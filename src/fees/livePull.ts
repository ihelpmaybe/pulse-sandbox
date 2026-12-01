/**
 * Prefer live quote stamps on desk nodes over static fee packs (read-only).
 */
import type { Node } from "@xyflow/react";
import type { LibertyNodeData } from "../modules/liberty";
import { libertyFeeHopFromData } from "../modules/liberty";
import { onrampFeeHopFromData, type OnrampNodeData } from "../modules/onramp";
import type { TradeNodeData } from "../TradeNode";
import { buildPulsexSwapFeeHop } from "./pulsexHop";
import type { FeeHop, FeeLeg, HopLiveStamp } from "./types";

export type LivePullKind = "live" | "pack" | "mixed";

export type HopPullNote = {
  hopId: string;
  kind: LivePullKind;
  detail: string;
};

function cloneHop(hop: FeeHop): FeeHop {
  return {
    ...hop,
    legs: hop.legs.map((leg) => ({ ...leg })),
    liveStamp: hop.liveStamp ? { ...hop.liveStamp } : hop.liveStamp,
  };
}

function weiStamp(
  amountInWei: string | undefined,
  amountOutWei: string | undefined,
  label: string,
  at?: number,
): HopLiveStamp | null {
  if (!amountInWei || !amountOutWei) return null;
  if (!/^\d+$/.test(amountInWei.trim()) || !/^\d+$/.test(amountOutWei.trim())) {
    return null;
  }
  try {
    if (BigInt(amountInWei) <= 0n || BigInt(amountOutWei) < 0n) return null;
  } catch {
    return null;
  }
  return { amountInWei: amountInWei.trim(), amountOutWei: amountOutWei.trim(), at, label };
}

function markQuoteLegs(legs: FeeLeg[], live: boolean): FeeLeg[] {
  if (!live) return legs.map((leg) => ({ ...leg }));
  return legs.map((leg) =>
    leg.kind === "pct" || leg.kind === "slippage"
      ? { ...leg, source: leg.source === "manual" ? ("quote" as const) : leg.source }
      : { ...leg },
  );
}

/** Liberty — live feePack stamp from Quote panel + optional in/out wei stamp. */
export function libertyHopFromDesk(data: LibertyNodeData): {
  hop: FeeHop;
  note: HopPullNote;
} {
  const hop = cloneHop(libertyFeeHopFromData(data));
  const rawLq = data.lastQuote;
  const lq =
    rawLq != null &&
    rawLq.venueId != null &&
    rawLq.venueId !== "liberty"
      ? null
      : rawLq;
  const hasQuote = lq != null && Number.isFinite(lq.at);
  hop.legs = markQuoteLegs(hop.legs, hasQuote);
  const stamp = lq
    ? weiStamp(lq.amountInWei, lq.destAmountWei, "Liberty quote", lq.at)
    : null;
  if (stamp) hop.liveStamp = stamp;

  const kind: LivePullKind = stamp ? "live" : hasQuote ? "mixed" : "pack";
  return {
    hop,
    note: {
      hopId: hop.id,
      kind,
      detail:
        kind === "live"
          ? "Liberty · live in/out stamp + feePack"
          : kind === "mixed"
            ? `Liberty · feePack @ ${lq?.protocolPct}% (no wei stamp)`
            : "Liberty · feePack only — Quote on node for live",
    },
  };
}

/** Rubic / ChangeNOW / on-ramp entry-door — feeHop + lastQuote. */
export function onrampHopFromDesk(data: OnrampNodeData): {
  hop: FeeHop;
  note: HopPullNote;
} {
  const hop = cloneHop(onrampFeeHopFromData(data));
  const rawLq = data.lastQuote;
  const lq =
    rawLq != null &&
    rawLq.venueId != null &&
    rawLq.venueId !== data.venueId
      ? null
      : rawLq;
  const hasQuote = lq != null && Number.isFinite(lq.at);
  const stampedSpread =
    hasQuote && lq.percentFee != null && Number.isFinite(lq.percentFee);
  hop.legs = markQuoteLegs(hop.legs, stampedSpread || hasQuote);

  let stamp: HopLiveStamp | null = null;
  let rubicWeiMismatch: string | null = null;
  if (lq?.destAmountWei && lq.amountIn) {
    const outWei = normalizeOutWei(lq.destAmountWei, data.venueId);
    const inWei = normalizeHumanOrWeiAmountIn(lq.amountIn, data.venueId);
    if (inWei && outWei) {
      stamp = weiStamp(inWei, outWei, `${data.venueLabel} quote`, lq.at);
    } else if (
      data.venueId === "rubic" &&
      lq.amountIn &&
      /^\d+(\.\d+)?$/.test(lq.amountIn.trim()) &&
      !/^\d+$/.test(lq.amountIn.trim())
    ) {
      rubicWeiMismatch = `Rubic amountIn is human (${lq.amountIn}) — liveStamp needs integer wei; stamped spread bps only`;
    } else if (data.venueId === "changenow") {
      // Human cross-asset amounts — note only; no wei stamp.
    }
  }

  if (stamp) hop.liveStamp = stamp;

  const isChangeNow = data.venueId === "changenow";
  if (isChangeNow && hasQuote && lq) {
    const noteLeg = changenowImpliedNoteLeg(lq.amountIn, lq.destAmount);
    if (!hop.legs.some((leg) => leg.id === noteLeg.id)) {
      hop.legs = [...hop.legs, noteLeg];
    }
  }
  let kind: LivePullKind = "pack";
  if (stamp) kind = "live";
  else if (hasQuote && stampedSpread) kind = "mixed";
  else if (hasQuote && isChangeNow) kind = "mixed";
  else if (hasQuote) kind = "mixed";

  let detail = `${data.venueLabel} · feePack / manual legs`;
  if (kind === "live") {
    detail = `${data.venueLabel} · live in/out stamp`;
  } else if (stampedSpread && lq) {
    detail = `${data.venueLabel} · spread ${lq.percentFee}% stamped · ${lq.providerType}`;
  } else if (hasQuote && isChangeNow) {
    detail = `${data.venueLabel} · ChangeNOW quote (fee in rate; no % breakdown · no implied bps)`;
  } else if (hasQuote) {
    detail = `${data.venueLabel} · lastQuote present — leg bps from pack`;
  }
  if (rubicWeiMismatch) {
    detail = `${detail} · ${rubicWeiMismatch}`;
  }

  return { hop, note: { hopId: hop.id, kind, detail } };
}

function normalizeOutWei(raw: string, venueId: OnrampNodeData["venueId"]): string | null {
  const t = raw.trim();
  if (!/^\d+$/.test(t)) {
    if (venueId === "changenow") return null;
    return null;
  }
  return t;
}

function changenowImpliedNoteLeg(
  amountIn: string | undefined,
  destAmount: string | undefined,
): FeeLeg {
  const inTxt = amountIn?.trim() || "?";
  const outTxt = destAmount?.trim() || "?";
  return {
    id: "changenow-rate-note",
    label: "ChangeNOW all-in rate",
    kind: "pct",
    bps: 0,
    source: "quote",
    note: `quoted ${inTxt} → ${outTxt} (fee in rate; no API % — not modeled as bps)`,
  };
}

/**
 * On-ramp quote amount may be human (Rubic) or API string (ChangeNOW).
 * Returns wei string only when input is already integer wei — no invented conversion.
 */
function normalizeHumanOrWeiAmountIn(
  raw: string,
  venueId: OnrampNodeData["venueId"],
): string | null {
  const t = raw.trim();
  if (/^\d+$/.test(t)) return t;
  if (venueId === "rubic" && /^\d+(\.\d+)?$/.test(t)) {
    return null;
  }
  return null;
}

export type TradeDeskLastQuote = {
  amountInWei: string;
  amountOutWei: string;
  at: number;
  venueId?: "pulsex" | "piteas" | "9mm";
  router?: string;
};

function readTradeLastQuote(
  node: Node,
  nodeVenue?: "pulsex" | "piteas" | "9mm",
): TradeDeskLastQuote | null {
  const lq = (node.data as { lastQuote?: TradeDeskLastQuote | null }).lastQuote;
  if (!lq?.amountInWei || !lq?.amountOutWei) return null;
  if (!/^\d+$/.test(lq.amountInWei) || !/^\d+$/.test(lq.amountOutWei)) return null;
  // Foreign venue stamp — ignore (venue switch / bad persist)
  if (lq.venueId && nodeVenue && lq.venueId !== nodeVenue) return null;
  return lq;
}

/** PulseX / Piteas / 9mm trade nodes — stamp when `data.lastQuote` exists. */
function foreignStampDetail(
  node: Node,
  nodeVenue: "pulsex" | "piteas" | "9mm",
): string | null {
  const raw = (node.data as { lastQuote?: TradeDeskLastQuote | null }).lastQuote;
  if (!raw?.venueId || raw.venueId === nodeVenue) return null;
  if (!raw.amountInWei || !raw.amountOutWei) return null;
  return `ignored lastQuote · stamp venue ${raw.venueId} ≠ node ${nodeVenue}`;
}

export function dexHopFromTradeDeskNode(node: Node): {
  hop: FeeHop;
  note: HopPullNote;
} {
  const data = node.data as Partial<TradeNodeData>;
  const venue = data.venueId ?? "pulsex";
  const lq = readTradeLastQuote(node, venue);
  const foreign = foreignStampDetail(node, venue);
  // Prefer stamp venue id when present (Fee Map pull filter)
  const stampVenue = lq?.venueId ?? venue;

  if (lq) {
    const hop = buildPulsexSwapFeeHop({
      amountIn: BigInt(lq.amountInWei),
      quoteOut: BigInt(lq.amountOutWei),
    });
    hop.id =
      stampVenue === "piteas"
        ? "hop-piteas"
        : stampVenue === "9mm"
          ? "hop-9mm"
          : hop.id;
    hop.label =
      stampVenue === "piteas"
        ? "Piteas"
        : stampVenue === "9mm"
          ? "9mm"
          : "PulseX";
    hop.role = "dex";
    /*
     * Keep pool pack bps for Fee Map $ scoring.
     * Do NOT impliedFeeBps(amountInWei, amountOutWei) — cross-asset quotes
     * (PLS→HEX) compare different units and read as ~100% fee → keep $0.
     * liveStamp still carries exact in/out for Route Opt / stamp match.
     */
    hop.liveStamp = {
      amountInWei: lq.amountInWei,
      amountOutWei: lq.amountOutWei,
      at: lq.at,
      label: `${hop.label} quote`,
    };
    const detail = foreign
      ? `${hop.label} · node lastQuote stamp · ${foreign}`
      : `${hop.label} · node lastQuote stamp`;
    return {
      hop: cloneHop(hop),
      note: {
        hopId: hop.id,
        kind: "live",
        detail,
      },
    };
  }

  const { hop } = pulsexPackOnly(node);
  const label =
    venue === "piteas" ? "Piteas" : venue === "9mm" ? "9mm" : "PulseX";
  hop.label = label;
  hop.id =
    venue === "piteas" ? "hop-piteas" : venue === "9mm" ? "hop-9mm" : hop.id;
  const detail = foreign
    ? `${label} · pool bps pack — ${foreign}`
    : `${label} · pool bps pack — run Quote on node for live stamp`;
  return {
    hop: cloneHop(hop),
    note: {
      hopId: hop.id,
      kind: "pack",
      detail,
    },
  };
}

function pulsexPackOnly(node: Node): { hop: FeeHop } {
  void node;
  const hop = buildPulsexSwapFeeHop({ amountIn: 0n, quoteOut: 0n });
  return { hop };
}

/** Implied fee bps from quoted in/out (same units); null if not computable. */
export function impliedFeeBps(amountIn: bigint, amountOut: bigint): number | null {
  if (amountIn <= 0n || amountOut < 0n || amountOut > amountIn) return null;
  const num = (amountIn - amountOut) * 10_000n;
  return Number(num / amountIn);
}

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
      /** hours-008 — ProveX/CEX doors with no chain read stay story, not invented live */
      return `story only · ${story.length} pack hop(s) · no live DEX stamp`;
    }
    return "nothing live on desk";
  }
  const liveBit = stamped.map((n) => `${n.detail} (${n.kind})`).join(" · ");
  const storyBit =
    story.length > 0 ? ` · story pack ${story.length}` : "";
  return `live: ${liveBit}${storyBit}`;
}

/** WAVE-600 #155 — toast when stamp venueId ≠ trade node venue. */
export function venueMismatchPullHint(
  notes: HopPullNote[] | undefined,
): string | null {
  if (!notes?.length) return null;
  const hits = notes.filter(
    (n) =>
      n.detail.includes("ignored lastQuote") ||
      n.detail.includes("stamp venue"),
  );
  if (!hits.length) return null;
  return hits.map((n) => n.detail).join(" · ");
}

/** Rubic human amountIn / ChangeNOW no-% — face banner from pull notes. */
export function onrampHonestyPullHint(
  notes: HopPullNote[] | undefined,
): string | null {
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