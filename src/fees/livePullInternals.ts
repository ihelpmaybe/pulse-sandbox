import type { Node } from "@xyflow/react";
import type { OnrampNodeData } from "../modules/onramp";
import { buildPulsexSwapFeeHop } from "./pulsexHop";
import type { FeeHop, FeeLeg, HopLiveStamp } from "./types";
import type { TradeDeskLastQuote } from "./livePullTypes";

export function cloneHop(hop: FeeHop): FeeHop {
  return {
    ...hop,
    legs: hop.legs.map((leg) => ({ ...leg })),
    liveStamp: hop.liveStamp ? { ...hop.liveStamp } : hop.liveStamp,
  };
}

export function weiStamp(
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

export function markQuoteLegs(legs: FeeLeg[], live: boolean): FeeLeg[] {
  if (!live) return legs.map((leg) => ({ ...leg }));
  return legs.map((leg) =>
    leg.kind === "pct" || leg.kind === "slippage"
      ? { ...leg, source: leg.source === "manual" ? ("quote" as const) : leg.source }
      : { ...leg },
  );
}

export function normalizeOutWei(raw: string, venueId: OnrampNodeData["venueId"]): string | null {
  const t = raw.trim();
  if (!/^\d+$/.test(t)) {
    if (venueId === "changenow") return null;
    return null;
  }
  return t;
}

export function changenowImpliedNoteLeg(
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

export function normalizeHumanOrWeiAmountIn(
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

export function readTradeLastQuote(
  node: Node,
  nodeVenue?: "pulsex" | "piteas" | "9mm",
): TradeDeskLastQuote | null {
  const lq = (node.data as { lastQuote?: TradeDeskLastQuote | null }).lastQuote;
  if (!lq?.amountInWei || !lq?.amountOutWei) return null;
  if (!/^\d+$/.test(lq.amountInWei) || !/^\d+$/.test(lq.amountOutWei)) return null;
  if (lq.venueId && nodeVenue && lq.venueId !== nodeVenue) return null;
  return lq;
}

export function foreignStampDetail(
  node: Node,
  nodeVenue: "pulsex" | "piteas" | "9mm",
): string | null {
  const raw = (node.data as { lastQuote?: TradeDeskLastQuote | null }).lastQuote;
  if (!raw?.venueId || raw.venueId === nodeVenue) return null;
  if (!raw.amountInWei || !raw.amountOutWei) return null;
  return `ignored lastQuote · stamp venue ${raw.venueId} ≠ node ${nodeVenue}`;
}

export function pulsexPackOnly(node: Node): { hop: FeeHop } {
  void node;
  const hop = buildPulsexSwapFeeHop({ amountIn: 0n, quoteOut: 0n });
  return { hop };
}