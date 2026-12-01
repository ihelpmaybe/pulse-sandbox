import { applyLegs } from './computeLegs';
import type {
  ApplyLegsOpts,
  FeeHop,
  FeeHopOut,
  FeeLeg,
  HopLiveStamp,
} from './types';

function liveStampMatches(
  stamp: HopLiveStamp | null | undefined,
  notionalIn: bigint,
): boolean {
  if (!stamp?.amountInWei) return false;
  try {
    return BigInt(stamp.amountInWei) === notionalIn;
  } catch {
    return false;
  }
}

function computeHopFromLiveStamp(
  hop: FeeHop,
  notionalIn: bigint,
  stamp: HopLiveStamp,
): FeeHopOut & { warnings: string[] } {
  let amountOut: bigint;
  try {
    amountOut = BigInt(stamp.amountOutWei);
  } catch {
    return {
      hopId: hop.id,
      label: hop.label,
      costBaseApprox: 0n,
      legs: [],
      notionalAfterHop: notionalIn,
      warnings: [`hop ${hop.id}: invalid liveStamp.amountOutWei`],
    };
  }
  if (amountOut < 0n) amountOut = 0n;
  const cost = notionalIn > amountOut ? notionalIn - amountOut : 0n;
  const warnings = [
    `hop ${hop.id}: live stamp @ ${stamp.amountInWei} → ${stamp.amountOutWei} (quote)`,
  ];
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
  const filtered = hop.legs.filter((leg) => leg.kind !== "slippage");
  return filtered.length > 0 ? filtered : hop.legs;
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
