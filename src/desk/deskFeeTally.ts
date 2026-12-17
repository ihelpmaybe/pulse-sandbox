/**
 * Top-bar Fee Map — average-user round trip from desk doors.
 * Workflow: buy → (bridge) → DEX → multiple → DEX → bridge out → CEX.
 */
import type { Node } from "@xyflow/react";
import { localAggregateDesk } from "./localAgg";
import {
  scoreCoastRoundTrip,
  scoreUserRoundTrip,
  USER_RT_MULTIPLE,
  USER_RT_NOTIONAL_USD,
} from "./userRoundTrip";
import { nextHopCue, shortHopLabel } from "./deskFeeTallyHelpers";
import type { DeskFeeTally } from "./deskFeeTallyTypes";

export type { DeskFeeTally } from "./deskFeeTallyTypes";

export function tallyDeskFees(nodes: Node[]): DeskFeeTally {
  const rt = scoreUserRoundTrip(nodes);

  if (rt.entry === "empty" && rt.hops.length === 0) {
    const coast = scoreCoastRoundTrip();
    const keepText = Number.isFinite(rt.keepUsd) ? rt.keepUsd.toFixed(0) : "0";
    const face = `empty · Coinbase keep ~$${keepText} · ${coast.face} · $${USER_RT_NOTIONAL_USD}→${USER_RT_MULTIPLE}× · Find path`;
    return {
      found: false,
      pathLine: "Suggest · planning defaults",
      face,
      title: [
        "Empty desk — Suggest opt compares default entry packs (no doors on map yet).",
        rt.title,
        "",
        coast.title,
        "",
        "Hit Find path or Coinbase path to land modules; Coast path via Suggest Apply.",
      ].join("\n"),
      nextHop: nextHopCue(nodes, coast.face),
    };
  }

  const pathLine =
    rt.hops.length > 0
      ? rt.hops.map((h) => shortHopLabel(h.label)).join(" → ")
      : "planning packs";
  const agg = localAggregateDesk(nodes);
  /* Only say “agg X” when ≥2 stamps compared — else cue/face fight */
  const aggBit =
    agg.best && agg.best.vs.length > 0 ? ` · agg ${agg.best.label}` : "";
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
    face,
    title,
    nextHop: nextHopCue(nodes, rt.face),
  };
}