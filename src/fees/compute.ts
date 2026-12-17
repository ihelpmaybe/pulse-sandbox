import { gasGuessWeiForRole } from './gasGuess';
import { applyLegs } from './computeLegs';
import { computeHop } from './computeHop';
import {
  FEE_SCHEMA_VERSION,
  type ApplyLegsOpts,
  type ComputeProfitParams,
  type Corridor,
  type CorridorComputeResult,
  type FeeHop,
  type FeeHopOut,
  type FeeLeg,
  type ProfitComputeResult,
} from './types';

const SUPPORTED_CORRIDOR_SCHEMA: ReadonlySet<number> = new Set([1, 2]);

export { applyLegs, flatUsdToWei } from './computeLegs';

export function resolvePlanningPriceUsd(corridor: Corridor): number {
  const p = corridor.planningPriceUsd;
  if (p !== undefined && Number.isFinite(p) && p > 0) return p;
  return 1;
}

function resolveDecimals(corridor: Corridor): number {
  const d = corridor.amountInDecimals;
  if (d !== undefined && Number.isInteger(d) && d >= 0 && d <= 36) return d;
  return 18;
}

export function computeCorridor(corridor: Corridor, amountInBase: bigint): CorridorComputeResult {
  const warnings: string[] = [];
  const hopsOut: FeeHopOut[] = [];
  let notional = amountInBase < 0n ? 0n : amountInBase;
  if (amountInBase < 0n) {
    warnings.push('negative amountInBase clamped to 0');
  }
  let totalCostBaseApprox = 0n;
  const opts: ApplyLegsOpts = {
    priceUsd: resolvePlanningPriceUsd(corridor),
    decimals: resolveDecimals(corridor),
  };
  const includeSlippage = corridor.includeSlippageLegs !== false;

  if (
    corridor.schemaVersion !== undefined &&
    !SUPPORTED_CORRIDOR_SCHEMA.has(corridor.schemaVersion)
  ) {
    warnings.push(
      `corridor schemaVersion ${corridor.schemaVersion} not in supported set [1, 2]`,
    );
  }

  if (!includeSlippage && corridor.hops.some((h) => h.legs.some((l) => l.kind === "slippage"))) {
    warnings.push("slippage buffer legs omitted (toggle off)");
  }

  const trimmedGasPlan = corridor.gasPlanningWei?.trim();
  if (trimmedGasPlan && /^\d+$/.test(trimmedGasPlan)) {
    warnings.push(
      `gas planning @ desk gasPrice · ~${trimmedGasPlan} wei simple-xfer (not deducted)`,
    );
  }

  for (const hop of corridor.hops) {
    const out = computeHop(hop, notional, opts, includeSlippage);
    hopsOut.push({
      hopId: out.hopId,
      label: out.label,
      costBaseApprox: out.costBaseApprox,
      legs: out.legs,
      notionalAfterHop: out.notionalAfterHop,
    });
    totalCostBaseApprox += out.costBaseApprox;
    notional = out.notionalAfterHop;
    warnings.push(...out.warnings);
  }

  return {
    schemaVersion: FEE_SCHEMA_VERSION,
    corridorId: corridor.id,
    hopsOut,
    totalCostBaseApprox,
    amountOutApprox: notional,
    warnings,
  };
}

/** Total approximate fee cost in base units for a corridor at a given input. */
export function sumCorridor(corridor: Corridor, amountInBase: bigint): bigint {
  return computeCorridor(corridor, amountInBase).totalCostBaseApprox;
}

/** Returns the corridor id with higher amountOutApprox (tie: lower total cost, then `a`). */
export function compareCorridors(a: Corridor, b: Corridor, amountInBase: bigint): string {
  const ra = computeCorridor(a, amountInBase);
  const rb = computeCorridor(b, amountInBase);
  if (ra.amountOutApprox > rb.amountOutApprox) return a.id;
  if (rb.amountOutApprox > ra.amountOutApprox) return b.id;
  if (ra.totalCostBaseApprox < rb.totalCostBaseApprox) return a.id;
  if (rb.totalCostBaseApprox < ra.totalCostBaseApprox) return b.id;
  return a.id;
}

function gasWeiFromLeg(leg: FeeLeg, warnings: string[]): bigint {
  if (leg.kind !== 'gas' || leg.flatWei === undefined) return 0n;
  const trimmed = leg.flatWei.trim();
  if (!trimmed) return 0n;
  if (!/^-?\d+$/.test(trimmed)) {
    warnings.push(`leg ${leg.id}: invalid gas flatWei "${leg.flatWei}"`);
    return 0n;
  }
  try {
    const v = BigInt(trimmed);
    if (v < 0n) {
      warnings.push(`leg ${leg.id}: negative gas flatWei ignored`);
      return 0n;
    }
    return v;
  } catch {
    warnings.push(`leg ${leg.id}: gas flatWei out of range`);
    return 0n;
  }
}

function hopHasGasLeg(hop: FeeHop): boolean {
  return hop.legs.some((leg) => leg.kind === 'gas');
}

/**
 * Sum explicit gas legs + manual per-role guesses for hops with no gas leg.
 * Gas does not affect notional; this is narrative / planning only.
 */
export function buildTotalGasNote(corridor: Corridor, warnings: string[]): string {
  let explicit = 0n;
  let guessed = 0n;
  let guessHopCount = 0;

  const entryLegs = corridor.entry?.legs ?? [];
  for (const leg of entryLegs) {
    explicit += gasWeiFromLeg(leg, warnings);
  }

  for (const hop of corridor.hops) {
    let hopGas = 0n;
    for (const leg of hop.legs) {
      hopGas += gasWeiFromLeg(leg, warnings);
    }
    if (hopGas === 0n && !hopHasGasLeg(hop)) {
      const g = gasGuessWeiForRole(hop.role);
      if (g > 0n) {
        guessed += g;
        guessHopCount += 1;
      }
    }
    explicit += hopGas;
  }

  for (const leg of corridor.exit?.legs ?? []) {
    explicit += gasWeiFromLeg(leg, warnings);
  }

  const parts = [
    `explicit gas legs ≈ ${explicit.toString()} wei`,
    guessed > 0n
      ? `manual role guesses ≈ ${guessed.toString()} wei (${guessHopCount} hop(s), claim_grade guessed)`
      : null,
  ].filter(Boolean);
  return parts.join('; ');
}

function baseToUsdApprox(amountBase: bigint, decimals: number, priceUsd: number): number | null {
  if (!Number.isFinite(priceUsd) || priceUsd < 0) return null;
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) return null;
  if (amountBase < 0n) return null;
  const base = 10n ** BigInt(decimals);
  const whole = amountBase / base;
  const frac = amountBase % base;
  const scale = 10 ** decimals;
  if (!Number.isFinite(scale) || scale === 0) return null;
  const human = Number(whole) + Number(frac) / scale;
  if (!Number.isFinite(human)) return null;
  const usd = human * priceUsd;
  return Number.isFinite(usd) ? usd : null;
}

/**
 * ENTRY → HOPS → EXIT → PROFIT. USD profit only when both manual entry and exit prices are set.
 */
export function computeProfit({
  amountInBase,
  entryPriceUsd,
  exitPriceUsd,
  corridor,
}: ComputeProfitParams): ProfitComputeResult {
  const warnings: string[] = [];
  let totalFeeBaseApprox = 0n;
  let notional = amountInBase < 0n ? 0n : amountInBase;
  let entryNotionalAfter: bigint | undefined;
  let exitNotionalAfter: bigint | undefined;

  if (amountInBase < 0n) {
    warnings.push('negative amountInBase clamped to 0');
  }

  const decimals = resolveDecimals(corridor);
  const includeSlippage = corridor.includeSlippageLegs !== false;
  const legOpts: ApplyLegsOpts = {
    priceUsd: resolvePlanningPriceUsd(corridor),
    decimals,
  };

  if (corridor.entry?.legs?.length) {
    const entryLegs = includeSlippage
      ? corridor.entry.legs
      : corridor.entry.legs.filter((l) => l.kind !== 'slippage');
    const entryApplied = applyLegs(notional, entryLegs, legOpts);
    totalFeeBaseApprox += entryApplied.totalCostBaseApprox;
    notional = entryApplied.notionalAfter;
    entryNotionalAfter = notional;
    warnings.push(...entryApplied.warnings);
  }

  const hopsResult = computeCorridor(corridor, notional);
  totalFeeBaseApprox += hopsResult.totalCostBaseApprox;
  notional = hopsResult.amountOutApprox;
  warnings.push(...hopsResult.warnings);

  if (corridor.exit?.legs?.length) {
    const exitLegs = includeSlippage
      ? corridor.exit.legs
      : corridor.exit.legs.filter((l) => l.kind !== 'slippage');
    const exitApplied = applyLegs(notional, exitLegs, legOpts);
    totalFeeBaseApprox += exitApplied.totalCostBaseApprox;
    notional = exitApplied.notionalAfter;
    exitNotionalAfter = notional;
    warnings.push(...exitApplied.warnings);
  }

  const totalGasNote = buildTotalGasNote(corridor, warnings);

  let profitUsdApprox: number | undefined;
  const hasEntryPrice = entryPriceUsd !== undefined;
  const hasExitPrice = exitPriceUsd !== undefined;

  if (hasEntryPrice && hasExitPrice) {
    const entryUsd = baseToUsdApprox(amountInBase < 0n ? 0n : amountInBase, decimals, entryPriceUsd!);
    const exitUsd = baseToUsdApprox(notional, decimals, exitPriceUsd!);
    if (entryUsd === null || exitUsd === null) {
      warnings.push('profitUsdApprox skipped: invalid decimals or price');
    } else {
      profitUsdApprox = exitUsd - entryUsd;
    }
  } else if (hasEntryPrice || hasExitPrice) {
    warnings.push('profitUsdApprox omitted — need both entryPriceUsd and exitPriceUsd (no oracle)');
  }

  return {
    schemaVersion: FEE_SCHEMA_VERSION,
    amountOutApprox: notional,
    totalFeeBaseApprox,
    totalGasNote,
    profitUsdApprox,
    warnings,
    entryNotionalAfter,
    hopsOut: hopsResult.hopsOut,
    exitNotionalAfter,
  };
}
