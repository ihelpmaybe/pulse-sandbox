import type { Corridor, HopLiveStamp } from "./types";

export type LiveStampMismatch = {
  hopLabel: string;
  stamp: HopLiveStamp;
  stampIn: bigint;
  corridorIn: bigint;
};

/** First hop whose liveStamp.amountInWei ≠ corridor amount (for one-click set). */
export function firstLiveStampMismatch(
  corridor: Corridor,
  amountInBase: bigint,
): LiveStampMismatch | null {
  for (const hop of corridor.hops) {
    const stamp = hop.liveStamp;
    if (!stamp?.amountInWei) continue;
    let stampIn: bigint;
    try {
      stampIn = BigInt(stamp.amountInWei);
    } catch {
      continue;
    }
    if (stampIn !== amountInBase) {
      return { hopLabel: hop.label, stamp, stampIn, corridorIn: amountInBase };
    }
  }
  return null;
}

/** Warnings when Fee Map human/wei input ≠ any hop liveStamp.amountInWei. */
export function liveStampAmountWarnings(
  corridor: Corridor,
  amountInBase: bigint,
): string[] {
  const warnings: string[] = [];
  for (const hop of corridor.hops) {
    const stamp = hop.liveStamp;
    if (!stamp?.amountInWei) continue;
    let stampIn: bigint;
    try {
      stampIn = BigInt(stamp.amountInWei);
    } catch {
      warnings.push(`hop ${hop.label}: liveStamp amountInWei invalid`);
      continue;
    }
    if (stampIn !== amountInBase) {
      warnings.push(
        `${hop.label}: liveStamp in ${stamp.amountInWei} ≠ corridor amount ${amountInBase.toString()} — rank/recalc uses fee legs for this hop`,
      );
    }
  }
  return warnings;
}