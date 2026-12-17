import { applyLegs } from './computeLegs';
import type {
  ApplyLegsOpts,
  FeeHop,
  FeeHopOut,
  FeeLeg,
  HopLiveStamp,
} from './types';

function parsePositiveDigits(raw: string | undefined): bigint | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  try {
    const val = BigInt(trimmed);
    return val > 0n ? val : null;
  } catch {
    return null;
  }
}

function parseNonNegativeDigits(raw: string | undefined): bigint | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  try {
    return BigInt(trimmed);
  } catch {
    return null;
  }
}

function liveStampMatches(
  stamp: HopLiveStamp | null | undefined,
  notionalIn: bigint,
): boolean {
  const stampIn = parsePositiveDigits(stamp?.amountInWei);
  return stampIn !== null && stampIn === notionalIn;
}

function computeHopFromLiveStamp(
  hop: FeeHop,
  notionalIn: bigint,
  stamp: HopLiveStamp,
): FeeHopOut & { warnings: string[] } {
  const amountOut = parseNonNegativeDigits(stamp.amountOutWei);
  if (amountOut === null) {
    return {
      hopId: hop.id,
      label: hop.label,
      costBaseApprox: 0n,
      legs: [],
      notionalAfterHop: notionalIn,
      warnings: [`hop ${hop.id}: invalid liveStamp.amountOutWei`],
    };
  }
  const cost = notionalIn > amountOut ? notionalIn - amountOut : 0n;
  const warnings = [
    `hop ${hop.id}: live stamp @ ${stamp.amountInWei.trim()} → ${stamp.amountOutWei.trim()} (quote)`,
  ];
  if (amountOut > notionalIn) {
    warnings.push(
      `hop ${hop.id}: live stamp out > in (${stamp.amountOutWei.trim()} > ${stamp.amountInWei.trim()}) — units/tokens may differ; cost treated as 0`,
    );
  }
  return {
    hopId: hop.id,
    label: hop.label,
    costBaseApprox: cost,
    legs: [
      {
        legId: `${hop.id}-live-stamp`,
        label: stamp.label ?? "Live quote out",
        kind: "pct",
        costBaseApprox: cost,
        deductedFromNotional: true,
      },
    ],
    notionalAfterHop: amountOut,
    warnings,
  };
}

function legsForCompute(
  hop: FeeHop,
  includeSlippage: boolean,
): FeeLeg[] {
  if (includeSlippage !== false) return hop.legs;
  return hop.legs.filter((leg) => leg.kind !== "slippage");
}

export function computeHop(
  hop: FeeHop,
  notionalIn: bigint,
  opts: ApplyLegsOpts,
  includeSlippageLegs?: boolean,
): FeeHopOut & { warnings: string[] } {
  const stamp = hop.liveStamp;
  if (stamp && liveStampMatches(stamp, notionalIn)) {
    return computeHopFromLiveStamp(hop, notionalIn, stamp);
  }
  const legs = legsForCompute(hop, includeSlippageLegs ?? true);
  const applied = applyLegs(notionalIn, legs, opts);
  const warnings = [...applied.warnings];
  if (stamp?.amountInWei && !liveStampMatches(stamp, notionalIn)) {
    warnings.push(
      `hop ${hop.id}: liveStamp in ${stamp.amountInWei} ≠ rank notional ${notionalIn.toString()} — using fee legs`,
    );
  }
  return {
    hopId: hop.id,
    label: hop.label,
    costBaseApprox: applied.totalCostBaseApprox,
    legs: applied.legs,
    notionalAfterHop: applied.notionalAfter,
    warnings,
  };
}
