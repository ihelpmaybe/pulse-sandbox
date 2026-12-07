import type { HopPullNote } from "./livePullTypes";

export function summarizeHopPullNotes(notes: HopPullNote[]): string[] {
  return notes.map((n) => `${n.kind}: ${n.detail}`);
}

/** Face hint: which hops got live / mixed stamps on pull. */
export function stampsAppliedHint(notes: HopPullNote[] | undefined): string | null {
  if (!notes?.length) return null;
  const stamped = notes.filter((n) => n.kind === "live" || n.kind === "mixed");
  const story = notes.filter((n) => n.kind === "pack");
  if (!stamped.length) {
    if (story.length) {
      return `story only · ${story.length} pack hop(s) · no live DEX stamp`;
    }
    return "nothing live on desk";
  }
  const liveBit = stamped.map((n) => `${n.detail} (${n.kind})`).join(" · ");
  const storyBit = story.length > 0 ? ` · story pack ${story.length}` : "";
  return `live: ${liveBit}${storyBit}`;
}

export function venueMismatchPullHint(notes: HopPullNote[] | undefined): string | null {
  if (!notes?.length) return null;
  const hits = notes.filter(
    (n) =>
      n.detail.includes("ignored lastQuote") ||
      n.detail.includes("stamp venue"),
  );
  if (!hits.length) return null;
  return hits.map((n) => n.detail).join(" · ");
}

export function onrampHonestyPullHint(notes: HopPullNote[] | undefined): string | null {
  if (!notes?.length) return null;
  const hits = notes.filter(
    (n) =>
      n.detail.includes("Rubic amountIn is human") ||
      n.detail.includes("fee in rate; no % breakdown") ||
      n.detail.includes("no implied bps"),
  );
  if (!hits.length) return null;
  return hits.map((n) => n.detail).join(" · ");
}