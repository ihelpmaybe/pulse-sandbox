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

type ParsedInboundCandidate = {
  venue: string;
  destHumanLabel?: string;
  destWeiLabel?: string;
  humanMicro: bigint | null;
  weiRaw: bigint | null;
  detail: string;
  at: number;
};

function parseBigIntSafe(raw: string | undefined): bigint | null {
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

function parseHumanToMicro(raw: string | undefined): bigint | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
  const [w, f = ""] = trimmed.split(".");
  const frac = (f + "000000").slice(0, 6);
  const units = `${w}${frac}`.replace(/^0+(?=\d)/, "");
  try {
    const val = BigInt(units || "0");
    return val > 0n ? val : null;
  } catch {
    return null;
  }
}

function candidateFromParts(
  venue: string,
  destHuman: string | undefined,
  destWei: string | undefined,
  detail: string,
  at: number,
): ParsedInboundCandidate | null {
  if (!Number.isFinite(at) || at <= 0) return null;
  const humanMicro = parseHumanToMicro(destHuman);
  const weiRaw = parseBigIntSafe(destWei);
  if (humanMicro === null && weiRaw === null) return null;
  return {
    venue,
    destHumanLabel: destHuman?.trim() || undefined,
    destWeiLabel: destWei?.trim() || undefined,
    humanMicro,
    weiRaw,
    detail,
    at,
  };
}

function candidateFromDeskCompareLine(
  line: VenueQuoteCompareLine,
): ParsedInboundCandidate | null {
  if (line.destHuman !== undefined || line.destWei !== undefined) {
    return candidateFromParts(
      line.venue,
      line.destHuman,
      line.destWei,
      line.detail ?? "",
      line.at,
    );
  }
  const out = String(line.amountOut).trim();
  if (!out || out === "—") return null;
  const isPureInt = /^\d+$/.test(out);
  return candidateFromParts(
    line.venue,
    isPureInt ? undefined : out,
    isPureInt ? out : undefined,
    line.detail ?? "",
    line.at,
  );
}

export function collectInboundQuoteCompare(nodes: Node[]): {
  rows: InboundCompareRow[];
  hint: string | null;
} {
  const candidates: ParsedInboundCandidate[] = [];

  const { liberty, rubic } = libertyRubicDeskCompare(nodes);
  for (const line of [liberty, rubic]) {
    if (!line) continue;
    const c = candidateFromDeskCompareLine(line);
    if (c) candidates.push(c);
  }

  for (const node of nodes) {
    if (
      node.type === "entry-door" &&
      node.data &&
      typeof node.data === "object" &&
      (node.data as OnrampNodeData).venueId
    ) {
      const data = node.data as OnrampNodeData;
      const lq = quoteForVenue(data.lastQuote, data.venueId);
      if (!lq) continue;
      if (data.venueId !== "changenow") continue;
      const c = candidateFromParts(
        data.venueLabel || data.venueId,
        lq.destAmount,
        lq.destAmountWei,
        lq.providerType + (lq.percentFee != null ? ` · ${lq.percentFee}%` : ""),
        lq.at,
      );
      if (c) candidates.push(c);
    }
  }

  const now = Date.now();
  const freshCandidates = candidates.filter((r) => now - r.at <= INBOUND_STALE_MS);
  const staleCount = candidates.length - freshCandidates.length;

  if (freshCandidates.length === 0) {
    const hint =
      candidates.length > 0
        ? `${candidates.length} stamp(s) older than 10m — re-quote on desk`
        : "Quote Liberty / Rubic / ChangeNOW on desk — stamps compare here";
    return { rows: [], hint };
  }

  // Pick a shared comparison scale across all fresh rows to prevent 18-dec wei
  // from overpowering 6-dec micro-human amounts.
  const allHaveHuman = freshCandidates.every((c) => c.humanMicro !== null);
  const allHaveWei = freshCandidates.every((c) => c.weiRaw !== null);
  const comparable = allHaveHuman || allHaveWei;
  const useHuman = allHaveHuman;

  const fresh: InboundCompareRow[] = freshCandidates.map((c) => {
    const pickHuman = useHuman
      ? true
      : allHaveWei
        ? false
        : c.humanMicro !== null;
    return {
      venue: c.venue,
      destLabel: pickHuman
        ? (c.destHumanLabel ?? c.destWeiLabel ?? "—")
        : (c.destWeiLabel ?? c.destHumanLabel ?? "—"),
      destAmount: pickHuman ? c.humanMicro! : c.weiRaw!,
      detail: c.detail,
      at: c.at,
    };
  });

  const staleNote =
    staleCount > 0 ? ` · ${staleCount} stale (>10m) hidden` : "";

  if (!comparable) {
    return {
      rows: fresh,
      hint: `mixed units (human vs wei) — re-quote in matching units to rank${staleNote}`,
    };
  }

  fresh.sort((a, b) =>
    a.destAmount < b.destAmount ? 1 : a.destAmount > b.destAmount ? -1 : 0,
  );

  const best = fresh[0]!;
  best.isBest = true;
  return {
    rows: fresh,
    hint: `best net ≈ ${best.venue} · ${best.destLabel} (notional; amounts may differ${staleNote})`,
  };
}
