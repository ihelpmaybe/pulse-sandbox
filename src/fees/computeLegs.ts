import {
  type ApplyLegsOpts,
  type ApplyLegsResult,
  type FeeLeg,
  type FeeLegOut,
} from './types';

const BPS_DENOM = 10_000n;

/** USD → base wei using manual planning price (USD per 1 human unit). */
export function flatUsdToWei(
  flatUsd: number,
  priceUsd: number,
  decimals: number,
): bigint | null {
  if (!Number.isFinite(flatUsd) || flatUsd < 0) return null;
  if (!Number.isFinite(priceUsd) || priceUsd <= 0) return null;
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) return null;
  const human = flatUsd / priceUsd;
  if (!Number.isFinite(human) || human < 0) return null;
  const places = Math.min(decimals, 12);
  const fixed = human.toFixed(places);
  if (!/^\d+(\.\d+)?$/.test(fixed)) return null;
  const [w, f = ''] = fixed.split('.');
  const frac = (f + '0'.repeat(decimals)).slice(0, decimals);
  try {
    return BigInt(w) * 10n ** BigInt(decimals) + BigInt(frac || '0');
  } catch {
    return null;
  }
}

function parseWeiString(raw: string, legId: string, warnings: string[]): bigint | null {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) {
    warnings.push(`leg ${legId}: invalid flatWei "${raw}"`);
    return null;
  }
  try {
    return BigInt(trimmed);
  } catch {
    warnings.push(`leg ${legId}: flatWei out of range`);
    return null;
  }
}

function legPctCost(remaining: bigint, bps: number, legId: string, warnings: string[]): bigint {
  if (!Number.isFinite(bps) || bps < 0) {
    warnings.push(`leg ${legId}: invalid bps ${String(bps)}`);
    return 0n;
  }
  if (bps === 0) return 0n;
  return (remaining * BigInt(Math.trunc(bps))) / BPS_DENOM;
}

function pushLegOut(
  acc: FeeLegOut[],
  leg: FeeLeg,
  costBaseApprox: bigint,
  deductedFromNotional: boolean,
): void {
  acc.push({
    legId: leg.id,
    label: leg.label,
    kind: leg.kind,
    costBaseApprox,
    deductedFromNotional,
  });
}

/**
 * Apply fee legs sequentially: pct/slippage take bps of **remaining** notional;
 * flatWei subtracts from notional; flatUsd converts via opts.priceUsd when set;
 * gas is listed as cost but does not reduce notional (separate asset).
 */
export function applyLegs(
  notionalIn: bigint,
  legs: FeeLeg[],
  opts: ApplyLegsOpts = {},
): ApplyLegsResult {
  const warnings: string[] = [];
  const legOuts: FeeLegOut[] = [];
  let remaining = notionalIn < 0n ? 0n : notionalIn;
  let totalCostBaseApprox = 0n;
  const priceUsd = opts.priceUsd;
  const decimals = opts.decimals ?? 18;
  const canPrice =
    priceUsd !== undefined && Number.isFinite(priceUsd) && priceUsd > 0;

  if (notionalIn < 0n) {
    warnings.push('negative amountInBase clamped to 0');
  }

  for (const leg of legs) {
    switch (leg.kind) {
      case 'pct':
      case 'slippage': {
        const bps = leg.bps ?? 0;
        if (leg.bps === undefined) {
          warnings.push(`leg ${leg.id}: ${leg.kind} missing bps, treated as 0`);
        }
        const cost = legPctCost(remaining, bps, leg.id, warnings);
        totalCostBaseApprox += cost;
        remaining = remaining > cost ? remaining - cost : 0n;
        pushLegOut(legOuts, leg, cost, true);
        break;
      }
      case 'flat': {
        let cost: bigint | null = null;
        if (leg.flatWei !== undefined) {
          cost = parseWeiString(leg.flatWei, leg.id, warnings);
        } else if (leg.flatUsd !== undefined) {
          if (canPrice) {
            cost = flatUsdToWei(leg.flatUsd, priceUsd!, decimals);
            if (cost === null) {
              warnings.push(
                `leg ${leg.id}: flatUsd=${leg.flatUsd} failed convert @ $${priceUsd}`,
              );
            } else {
              warnings.push(
                `leg ${leg.id}: flatUsd=$${leg.flatUsd} → base @ $${priceUsd}/unit (manual)`,
              );
            }
          } else {
            warnings.push(
              `leg ${leg.id}: flatUsd=$${leg.flatUsd} held — set planning $/unit to apply`,
            );
            pushLegOut(legOuts, leg, 0n, false);
            break;
          }
        } else {
          warnings.push(`leg ${leg.id}: flat missing flatWei / flatUsd`);
          pushLegOut(legOuts, leg, 0n, false);
          break;
        }
        if (cost === null) {
          pushLegOut(legOuts, leg, 0n, false);
          break;
        }
        if (cost < 0n) {
          warnings.push(`leg ${leg.id}: negative flat ignored`);
          pushLegOut(legOuts, leg, 0n, false);
          break;
        }
        totalCostBaseApprox += cost;
        remaining = remaining > cost ? remaining - cost : 0n;
        pushLegOut(legOuts, leg, cost, true);
        break;
      }
      case 'gas': {
        let cost = 0n;
        if (leg.flatWei !== undefined) {
          const parsed = parseWeiString(leg.flatWei, leg.id, warnings);
          if (parsed !== null && parsed >= 0n) cost = parsed;
        } else if (leg.flatUsd !== undefined) {
          if (canPrice) {
            const converted = flatUsdToWei(leg.flatUsd, priceUsd!, decimals);
            if (converted !== null) {
              cost = converted;
              warnings.push(
                `leg ${leg.id}: gas flatUsd=$${leg.flatUsd} → listed base @ $${priceUsd} (not deducted)`,
              );
            } else {
              warnings.push(`leg ${leg.id}: gas flatUsd convert failed`);
            }
          } else {
            warnings.push(
              `leg ${leg.id}: gas flatUsd=$${leg.flatUsd} held — set planning $/unit`,
            );
          }
        } else {
          warnings.push(`leg ${leg.id}: gas missing flatWei / flatUsd`);
        }
        if (cost > 0n) {
          warnings.push(
            `leg ${leg.id}: gas cost may be separate native asset — not deducted from corridor notional`,
          );
        }
        totalCostBaseApprox += cost;
        pushLegOut(legOuts, leg, cost, false);
        break;
      }
      default: {
        const _exhaustive: never = leg.kind;
        warnings.push(`leg ${leg.id}: unknown kind ${String(_exhaustive)}`);
      }
    }
  }

  return {
    notionalAfter: remaining,
    totalCostBaseApprox,
    legs: legOuts,
    warnings,
  };
}
