/**
 * Thin compare strip — reads stamped `lastQuote` on desk nodes (no new quote engine).
 */
import type { Node } from "@xyflow/react";
import type { OnrampNodeData } from "../modules/onramp";
import { quoteForVenue } from "./quoteForVenue";
import {
  libertyRubicDeskCompare,
  type VenueQuoteCompareLine,
} from "./deskQuoteScan";

const INBOUND_STALE_MS = 10 * 60 * 1000;

export type InboundCompareRow = {
  venue: string;
  destLabel: string;
  destAmount: bigint;
  detail: string;
  at: number;
  /** Highest net out (best / “cheapest” path by destination). */
  isBest?: boolean;
};

function parseBigIntSafe(raw: string | undefined): bigint | null {
  if (!raw || !/^\d+$/.test(raw.trim())) return null;
  try {
    return BigInt(raw.trim());
  } catch {
    return null;
  }
}

function rowFromParts(
  venue: string,
  destHuman: string | undefined,
  destWei: string | undefined,
  detail: string,
  at: number,
): InboundCompareRow | null {
  const destAmount =
    parseBigIntSafe(destWei) ??
    (destHuman && /^\d+(\.\d+)?$/.test(destHuman.trim())
      ? (() => {
          const [w, f = ""] = destHuman.trim().split(".");
          const frac = (f + "000000").slice(0, 6);
          const units = `${w}${frac}`.replace(/^0+(?=\d)/, "");
          try {
            return BigInt(units || "0");
          } catch {
            return null;
          }
        })()
      : null);
  if (destAmount === null || destAmount <= 0n) return null;
  return {
    venue,
    destLabel: destHuman ?? destWei ?? "—",
    destAmount,
    detail,
    at,
  };
}

function rowFromDeskCompareLine(line: VenueQuoteCompareLine): InboundCompareRow | null {
  const out = String(line.amountOut);
  const destWei = /^\d+$/.test(out) ? out : undefined;
  const destHuman = destWei ? undefined : out !== "—" ? out : undefined;
  return rowFromParts(line.venue, destHuman, destWei, line.detail ?? "", line.at);
}

export function collectInboundQuoteCompare(nodes: Node[]): {
  rows: InboundCompareRow[];
  hint: string | null;
} {
  const rows: InboundCompareRow[] = [];

  const { liberty, rubic } = libertyRubicDeskCompare(nodes);
  for (const line of [liberty, rubic]) {
    if (!line) continue;
    const r = rowFromDeskCompareLine(line);
    if (r) rows.push(r);
  }

  for (const node of nodes) {
    if (
      node.type === "entry-door" &&
      (node.data as OnrampNodeData).venueId
    ) {
      const data = node.data as OnrampNodeData;
      const lq = quoteForVenue(data.lastQuote, data.venueId);
      if (!lq) continue;
      if (data.venueId !== "changenow") continue;
      const r = rowFromParts(
        data.venueLabel || data.venueId,
        lq.destAmount,
        lq.destAmountWei,
        lq.providerType + (lq.percentFee != null ? ` · ${lq.percentFee}%` : ""),
        lq.at,
      );
      if (r) rows.push(r);
    }
  }

  const now = Date.now();
  const fresh = rows.filter((r) => now - r.at <= INBOUND_STALE_MS);
  const staleCount = rows.length - fresh.length;

  fresh.sort((a, b) =>
    a.destAmount < b.destAmount ? 1 : a.destAmount > b.destAmount ? -1 : 0,
  );

  if (fresh.length === 0) {
    const hint =
      rows.length > 0
        ? `${rows.length} stamp(s) older than 10m — re-quote on desk`
        : "Quote Liberty / Rubic / ChangeNOW on desk — stamps compare here";
    return { rows: [], hint };
  }

  const best = fresh[0]!;
  best.isBest = true;
  const staleNote =
    staleCount > 0 ? ` · ${staleCount} stale (>10m) hidden` : "";
  return {
    rows: fresh,
    hint: `best net ≈ ${best.venue} · ${best.destLabel} (notional; amounts may differ${staleNote})`,
  };
}
