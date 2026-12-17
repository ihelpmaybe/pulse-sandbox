import {
  type ApplyLegsOpts,
  type ApplyLegsResult,
  type FeeLeg,
  type FeeLegOut,
} from './types';

const BPS_DENOM = 10_000n;
const MAX_BPS = 10_000;
const SUB_BPS_SCALE = 100;
const SUB_BPS_DENOM = BPS_DENOM * BigInt(SUB_BPS_SCALE);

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
  const places = Math.min(decimals, 18);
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
  let effectiveBps = bps;
  if (effectiveBps > MAX_BPS) {
    warnings.push(`leg ${legId}: bps ${bps} exceeds ${MAX_BPS} (100%), clamped to ${MAX_BPS}`);
    effectiveBps = MAX_BPS;
  }
  const scaled = Math.round(effectiveBps * SUB_BPS_SCALE);
  if (scaled <= 0) return 0n;
  return (remaining * BigInt(scaled)) / SUB_BPS_DENOM;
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
  const rawDecimals = opts.decimals;
  let decimals = 18;
  if (rawDecimals !== undefined) {
    if (Number.isInteger(rawDecimals) && rawDecimals >= 0 && rawDecimals <= 36) {
      decimals = rawDecimals;
    } else {
      warnings.push(`invalid decimals ${String(rawDecimals)}, defaulted to 18`);
    }
  }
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
        const hasFlatWei = leg.flatWei !== undefined && leg.flatWei.trim() !== '';
        if (hasFlatWei) {
          cost = parseWeiString(leg.flatWei!, leg.id, warnings);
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
        if (cost > remaining) {
          warnings.push(`leg ${leg.id}: flat fee exceeds remaining notional; output clamped to 0`);
        }
        totalCostBaseApprox += cost;
        remaining = remaining > cost ? remaining - cost : 0n;
        pushLegOut(legOuts, leg, cost, true);
        break;
      }
      case 'gas': {
        let cost = 0n;
        const hasFlatWei = leg.flatWei !== undefined && leg.flatWei.trim() !== '';
        // Prefer USD conversion into corridor base units so 18-dec native gas wei
        // is never mixed directly into non-18-dec token totals (e.g. 6-dec USDC).
        if (leg.flatUsd !== undefined && canPrice) {
          if (!Number.isFinite(leg.flatUsd) || leg.flatUsd < 0) {
            warnings.push(`leg ${leg.id}: invalid gas flatUsd ${String(leg.flatUsd)} ignored`);
          } else {
            const converted = flatUsdToWei(leg.flatUsd, priceUsd!, decimals);
            if (converted !== null) {
              cost = converted;
              warnings.push(
                `leg ${leg.id}: gas flatUsd=$${leg.flatUsd} → listed base @ $${priceUsd} (not deducted)`,
              );
            } else {
              warnings.push(`leg ${leg.id}: gas flatUsd convert failed`);
            }
          }
        } else if (hasFlatWei) {
          const parsed = parseWeiString(leg.flatWei!, leg.id, warnings);
          if (parsed !== null && parsed < 0n) {
            warnings.push(`leg ${leg.id}: negative gas flatWei ignored`);
          } else if (parsed !== null && parsed > 0n) {
            if (decimals !== 18) {
              warnings.push(
                `leg ${leg.id}: native 18-dec gas flatWei (${parsed.toString()} wei) not added to ${decimals}-dec corridor total — set gas flatUsd`,
              );
            } else {
              cost = parsed;
            }
          }
        } else if (leg.flatUsd !== undefined) {
          warnings.push(
            `leg ${leg.id}: gas flatUsd=$${leg.flatUsd} held — set planning $/unit`,
          );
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
