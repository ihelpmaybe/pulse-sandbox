/**
 * Read-only scan of desk node quote stamps (no RPC).
 */
import type { Node } from "@xyflow/react";
import type { LibertyNodeData } from "../modules/liberty";
import type { OnrampNodeData } from "../modules/onramp";
import { quoteForVenue } from "./quoteForVenue";
import {
  tradeModuleId,
  type TradeLastQuote,
  type TradeVenue,
} from "../modules/trade";

export type DeskQuoteFreshness = {
  /** Latest lastQuote.at across scanned nodes */
  maxQuoteAt: number;
  /** Node ids with a finite lastQuote.at */
  quotedNodeIds: string[];
};

function readQuoteAt(node: Node): number | null {
  const lq = (node.data as { lastQuote?: { at?: number } | null } | undefined)?.lastQuote;
  if (lq == null || typeof lq.at !== "number" || !Number.isFinite(lq.at) || lq.at <= 0) {
    return null;
  }
  return lq.at;
}

export function scanDeskQuoteFreshness(nodes: Node[]): DeskQuoteFreshness {
  let maxQuoteAt = 0;
  const quotedNodeIds: string[] = [];
  for (const n of nodes) {
    const at = readQuoteAt(n);
    if (at === null) continue;
    quotedNodeIds.push(n.id);
    if (at > maxQuoteAt) maxQuoteAt = at;
  }
  return { maxQuoteAt, quotedNodeIds };
}

export type VenueQuoteCompareLine = {
  venue: string;
  amountIn: string;
  amountOut: string;
  /** Explicit human destination amount when available (avoids wei vs human ambiguity). */
  destHuman?: string;
  /** Explicit base-unit wei destination amount when available. */
  destWei?: string;
  at: number;
  venueId?: TradeVenue["id"];
  detail?: string;
};

export type LibertyRubicCompare = {
  liberty: VenueQuoteCompareLine | null;
  rubic: VenueQuoteCompareLine | null;
};

/** Side-by-side last quotes when both Liberty + Rubic nodes exist (read-only). */
export function libertyRubicDeskCompare(nodes: Node[]): LibertyRubicCompare {
  let liberty: VenueQuoteCompareLine | null = null;
  let rubic: VenueQuoteCompareLine | null = null;

  for (const n of nodes) {
    if (!n.data || typeof n.data !== "object") continue;
    if (n.type === "liberty" || n.id === "entry-liberty") {
      const data = n.data as LibertyNodeData;
      const lq = quoteForVenue(data.lastQuote, "liberty");
      if (lq && Number.isFinite(lq.at) && lq.at > 0) {
        liberty = {
          venue: "Liberty",
          amountIn: lq.amountInWei ?? "—",
          amountOut: lq.destAmountWei ?? lq.destHuman ?? "—",
          destHuman: lq.destHuman,
          destWei: lq.destAmountWei,
          at: lq.at,
          detail: `${lq.protocolPct}% · ${lq.routeType}`,
        };
      }
    }
    if (n.type === "onramp" || n.type === "entry-door") {
      const data = n.data as OnrampNodeData;
      if (data.venueId !== "rubic") continue;
      const lq = quoteForVenue(data.lastQuote, data.venueId);
      if (lq && Number.isFinite(lq.at) && lq.at > 0) {
        rubic = {
          venue: data.venueLabel || "Rubic",
          amountIn: lq.amountIn ?? "—",
          amountOut: lq.destAmount ?? lq.destAmountWei ?? "—",
          destHuman: lq.destAmount,
          destWei: lq.destAmountWei,
          at: lq.at,
          detail:
            lq.percentFee != null
              ? `${lq.percentFee}% · ${lq.providerType}`
              : lq.providerType,
        };
      }
    }
  }

  return { liberty, rubic };
}

export type DeskDexVenue = {
  id: "pulsex" | "piteas" | "9mm";
  label: string;
};

const DEX_LABELS: Record<DeskDexVenue["id"], string> = {
  pulsex: "PulseX",
  piteas: "Piteas",
  "9mm": "9mm",
};

/** Unique DEX venues present on the desk (PulseX / Piteas / 9mm). */
export function listDeskDexVenues(nodes: Node[]): DeskDexVenue[] {
  const dexIds = new Set<DeskDexVenue["id"]>();
  for (const n of nodes) {
    if (n.id === tradeModuleId("pulsex")) dexIds.add("pulsex");
    if (n.id === tradeModuleId("piteas")) dexIds.add("piteas");
    if (n.id === tradeModuleId("9mm")) dexIds.add("9mm");
    if (n.type === "trade") {
      const v = (n.data as { venueId?: string } | undefined)?.venueId;
      if (v === "pulsex" || v === "piteas" || v === "9mm") dexIds.add(v);
    }
  }
  return (["pulsex", "piteas", "9mm"] as const)
    .filter((id) => dexIds.has(id))
    .map((id) => ({ id, label: DEX_LABELS[id] }));
}

/** True when desk has PulseX + another DEX — corridor B can pull alt DEX hop. */
export function canPullCorridorB(nodes: Node[]): boolean {
  return listDeskDexVenues(nodes).length >= 2;
}

export type NineMmPulsexCompare = {
  pulsex: VenueQuoteCompareLine | null;
  nineMm: VenueQuoteCompareLine | null;
};

function tradeStampLine(
  venue: TradeVenue["id"],
  label: string,
  lq: TradeLastQuote | null | undefined,
  nodeVenue: TradeVenue["id"] | undefined,
): VenueQuoteCompareLine | null {
  if (!lq || !Number.isFinite(lq.at)) return null;
  if (lq.venueId && nodeVenue && lq.venueId !== nodeVenue) return null;
  if (lq.venueId && lq.venueId !== venue) return null;
  return {
    venue: label,
    amountIn: lq.amountInWei,
    amountOut: lq.amountOutWei,
    at: lq.at,
    venueId: lq.venueId ?? venue,
  };
}

/** Side-by-side when both PulseX + 9mm have stamped lastQuote (read-only). */
export function nineMmPulsexDeskCompare(nodes: Node[]): NineMmPulsexCompare {
  let pulsex: VenueQuoteCompareLine | null = null;
  let nineMm: VenueQuoteCompareLine | null = null;

  for (const n of nodes) {
    if (n.type !== "trade" || !n.data || typeof n.data !== "object") continue;
    const data = n.data as {
      venueId?: TradeVenue["id"];
      lastQuote?: TradeLastQuote | null;
    };
    const lq = data.lastQuote;
    if (data.venueId === "pulsex" || n.id === tradeModuleId("pulsex")) {
      pulsex =
        tradeStampLine("pulsex", "PulseX", lq, data.venueId) ?? pulsex;
    }
    if (data.venueId === "9mm" || n.id === tradeModuleId("9mm")) {
      nineMm = tradeStampLine("9mm", "9mm", lq, data.venueId) ?? nineMm;
    }
  }

  return { pulsex, nineMm };
}
