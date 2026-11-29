/**
 * Local aggregator — rank desk DEX/agg stamps (PulseX / Piteas / 9mm).
 * Not a new on-chain router: wrap existing lastQuote stamps + shelf venues.
 */
import type { Node } from "@xyflow/react";
import {
  listDeskDexVenues,
  type DeskDexVenue,
} from "../fees/deskQuoteScan";
import {
  tradeModuleId,
  TRADE_VENUES,
  type TradeLastQuote,
  type TradeVenue,
} from "../modules/trade";

export type LocalAggPick = {
  venueId: TradeVenue["id"];
  label: string;
  amountOutWei: bigint;
  amountInWei: string;
  at: number;
  /** Other stamped venues compared. */
  vs: string[];
};

export type LocalAggResult = {
  /** Best stamped out among desk DEX/aggs (same amountIn when possible). */
  best: LocalAggPick | null;
  onDesk: DeskDexVenue[];
  /** Venues not on the map yet — add to widen the local agg. */
  missing: DeskDexVenue[];
  hint: string;
};

function readTradeStamp(node: Node): {
  venueId: TradeVenue["id"];
  lq: TradeLastQuote;
} | null {
  if (node.type !== "trade") return null;
  const data = node.data as {
    venueId?: TradeVenue["id"];
    lastQuote?: TradeLastQuote | null;
  };
  let venueId = data.venueId;
  if (!venueId) {
    if (node.id === tradeModuleId("pulsex")) venueId = "pulsex";
    else if (node.id === tradeModuleId("piteas")) venueId = "piteas";
    else if (node.id === tradeModuleId("9mm")) venueId = "9mm";
  }
  if (!venueId || !data.lastQuote || !Number.isFinite(data.lastQuote.at)) {
    return null;
  }
  if (!/^\d+$/.test(data.lastQuote.amountOutWei.trim())) return null;
  return { venueId, lq: data.lastQuote };
}

/**
 * Pick the best desk DEX/aggregator quote. User “aggregates their own trades”
 * by putting venues on the map and stamping quotes — we rank locally.
 */
export function localAggregateDesk(nodes: Node[]): LocalAggResult {
  const onDesk = listDeskDexVenues(nodes);
  const allIds = TRADE_VENUES.map((v) => v.id);
  const onSet = new Set(onDesk.map((d) => d.id));
  const missing: DeskDexVenue[] = allIds
    .filter((id) => !onSet.has(id))
    .map((id) => ({
      id,
      label: TRADE_VENUES.find((v) => v.id === id)?.label ?? id,
    }));

  const stamps: LocalAggPick[] = [];
  for (const n of nodes) {
    const s = readTradeStamp(n);
    if (!s) continue;
    try {
      stamps.push({
        venueId: s.venueId,
        label:
          TRADE_VENUES.find((v) => v.id === s.venueId)?.label ?? s.venueId,
        amountOutWei: BigInt(s.lq.amountOutWei.trim()),
        amountInWei: s.lq.amountInWei,
        at: s.lq.at,
        vs: [],
      });
    } catch {
      /* skip bad wei */
    }
  }

  if (stamps.length === 0) {
    return {
      best: null,
      onDesk,
      missing,
      hint:
        onDesk.length === 0
          ? "Add PulseX + Piteas + 9mm — local agg ranks their quotes"
          : onDesk.length === 1
            ? `Only ${onDesk[0].label} on map · add Piteas/9mm and stamp quotes`
            : "Stamp quotes on each DEX/agg — local agg picks the best out",
    };
  }

  /* Prefer same amountIn cohort when ≥2 share it */
  const byIn = new Map<string, LocalAggPick[]>();
  for (const s of stamps) {
    const list = byIn.get(s.amountInWei) ?? [];
    list.push(s);
    byIn.set(s.amountInWei, list);
  }
  let cohort = stamps;
  for (const list of byIn.values()) {
    if (list.length >= 2) {
      cohort = list;
      break;
    }
  }

  let best = cohort[0]!;
  for (const s of cohort) {
    if (s.amountOutWei > best.amountOutWei) best = s;
  }
  best = {
    ...best,
    vs: cohort.filter((s) => s.venueId !== best.venueId).map((s) => s.label),
  };

  return {
    best,
    onDesk,
    missing,
    hint:
      best.vs.length > 0
        ? `Local agg · ${best.label} best out vs ${best.vs.join(" / ")}`
        : `Local agg · only ${best.label} stamped — add another venue to compare`,
  };
}
