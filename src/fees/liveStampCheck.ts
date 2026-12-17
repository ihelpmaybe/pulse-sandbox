import type { Corridor, HopLiveStamp } from "./types";

export type LiveStampMismatch = {
  hopLabel: string;
  stamp: HopLiveStamp;
  stampIn: bigint;
  corridorIn: bigint;
};

function parsePositiveStampWei(raw: string | undefined): bigint | null {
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

/** First hop whose liveStamp.amountInWei ≠ corridor amount (for one-click set). */
export function firstLiveStampMismatch(
  corridor: Corridor,
  amountInBase: bigint,
): LiveStampMismatch | null {
  for (const hop of corridor.hops) {
    const stamp = hop.liveStamp;
    if (!stamp?.amountInWei) continue;
    const stampIn = parsePositiveStampWei(stamp.amountInWei);
    if (stampIn === null) continue;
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
    const stampIn = parsePositiveStampWei(stamp.amountInWei);
    if (stampIn === null) {
      warnings.push(`hop ${hop.label}: liveStamp amountInWei invalid`);
      continue;
    }
    if (stampIn !== amountInBase) {
      warnings.push(
        `${hop.label}: liveStamp in ${stamp.amountInWei.trim()} ≠ corridor amount ${amountInBase.toString()} — rank/recalc uses fee legs for this hop`,
      );
    }
  }
  return warnings;
}