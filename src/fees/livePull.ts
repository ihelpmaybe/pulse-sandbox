/**
 * Prefer live quote stamps on desk nodes over static fee packs (read-only).
 */
import type { Node } from "@xyflow/react";
import type { LibertyNodeData } from "../modules/liberty";
import { libertyFeeHopFromData } from "../modules/liberty";
import { onrampFeeHopFromData, type OnrampNodeData } from "../modules/onramp";
import type { TradeNodeData } from "../TradeNode";
import { buildPulsexSwapFeeHop } from "./pulsexHop";
import type { FeeHop, HopLiveStamp } from "./types";
import { quoteForVenue } from "./quoteForVenue";
import {
  changenowImpliedNoteLeg,
  cloneHop,
  foreignStampDetail,
  markQuoteLegs,
  normalizeHumanOrWeiAmountIn,
  normalizeOutWei,
  pulsexPackOnly,
  readTradeLastQuote,
  weiStamp,
} from "./livePullInternals";
import type { HopPullNote, LivePullKind } from "./livePullTypes";

export type { HopPullNote, LivePullKind, TradeDeskLastQuote } from "./livePullTypes";
export {
  onrampHonestyPullHint,
  stampsAppliedHint,
  summarizeHopPullNotes,
  venueMismatchPullHint,
} from "./livePullNotes";

/** Liberty — live feePack stamp from Quote panel + optional in/out wei stamp. */
export function libertyHopFromDesk(data: LibertyNodeData): {
  hop: FeeHop;
  note: HopPullNote;
} {
  const hop = cloneHop(libertyFeeHopFromData(data));
  const lq = quoteForVenue(data.lastQuote, "liberty");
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
  const lq = quoteForVenue(data.lastQuote, data.venueId);
  const hasQuote = lq != null && Number.isFinite(lq.at);
  const stampedSpread = hasQuote && lq.percentFee != null && Number.isFinite(lq.percentFee)
    && hop.legs.some(leg => leg.id === "onramp-spread" && leg.source === "quote"
      && leg.bps === Math.round(lq.percentFee! * 100));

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
      rubicWeiMismatch = `Rubic amountIn is human (${lq.amountIn}) — liveStamp needs integer wei`;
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

export function dexHopFromTradeDeskNode(node: Node): {
  hop: FeeHop;
  note: HopPullNote;
} {
  const data = node.data as Partial<TradeNodeData>;
  const venue = data.venueId ?? "pulsex";
  const lq = readTradeLastQuote(node, venue);
  const foreign = foreignStampDetail(node, venue);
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

/** Implied fee bps from quoted in/out (same units); null if not computable. */
export function impliedFeeBps(amountIn: bigint, amountOut: bigint): number | null {
  if (amountIn <= 0n || amountOut < 0n || amountOut > amountIn) return null;
  const num = (amountIn - amountOut) * 10_000n;
  return Number(num / amountIn);
}