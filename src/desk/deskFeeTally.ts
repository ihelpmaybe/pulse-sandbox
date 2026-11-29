/**
 * Top-bar Fee Map — average-user round trip from desk doors.
 * Workflow: buy → (bridge) → DEX → multiple → DEX → bridge out → CEX.
 */
import type { Node } from "@xyflow/react";
import { localAggregateDesk } from "./localAgg";
import {
  scoreUserRoundTrip,
  USER_RT_MULTIPLE,
  USER_RT_NOTIONAL_USD,
} from "./userRoundTrip";
import { nextHopCue, shortHopLabel } from "./deskFeeTallyHelpers";
import type { DeskFeeTally } from "./deskFeeTallyTypes";

export type { DeskFeeTally, DeskOptSuggestion } from "./deskFeeTallyTypes";
export { suggestDeskOpt, suggestionAfterApply } from "./deskFeeTallySuggest";

export function tallyDeskFees(nodes: Node[]): DeskFeeTally {
  const rt = scoreUserRoundTrip(nodes);

  if (rt.entry === "empty" && rt.hops.length === 0) {
    return {
      found: false,
      pathLine: "",
      totalBps: null,
      face: `empty · Find path or Coinbase path · $${USER_RT_NOTIONAL_USD}→${USER_RT_MULTIPLE}× scored here`,
      title:
        "Average user: bank → Coinbase → ETH → OmniBridge → PulseX (bridged→PLS) → moon → sell → bridge out → Coinbase. Hit Find path or Coinbase path; Fee Map tallies that loop.",
      nextHop: nextHopCue(nodes, ""),
    };
  }

  const pathLine =
    rt.hops.length > 0
      ? rt.hops.map((h) => shortHopLabel(h.label)).join(" → ")
      : "planning packs";
  const agg = localAggregateDesk(nodes);
  /* Only say “agg X” when ≥2 stamps compared — else cue/face fight */
  const aggBit =
    agg.best && agg.best.vs.length > 0
      ? ` · agg ${agg.best.label}`
      : agg.onDesk.length > 0 && !agg.best
        ? " · stamp DEX/agg"
        : agg.best
          ? " · stamp another DEX to compare"
          : "";
  const face = `${pathLine} · ${rt.face}${aggBit}`;
  const title = [
    rt.title,
    "",
    agg.hint,
    rt.entry === "mixed"
      ? "Mixed doors — strip scores Coast only until you drop Coinbase."
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    found: true,
    pathLine,
    totalBps: null,
    face,
    title,
    nextHop: nextHopCue(nodes, rt.face),
  };
}