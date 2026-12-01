/**
 * Kraken public REST ticker — planning prices only (no keys).
 * https://api.kraken.com/0/public/Ticker
 */

import { coalesce, POLITE, politeFetch } from "../lib/polite";

export const KRAKEN_PUBLIC_API = "https://api.kraken.com/0/public" as const;
export const DEFAULT_KRAKEN_PLANNING_PAIR = "XETHZUSD" as const;

export type KrakenTickerSnap = {
  pair: string;
  lastUsd: number;
  bidUsd: number;
  askUsd: number;
  vol24h: number;
  fetchedAt: number;
};

export type KrakenTickerResult =
  | { ok: true; snap: KrakenTickerSnap }
  | { ok: false; error: string };

function numAt(row: unknown, idx: number): number | null {
  if (!Array.isArray(row) || row.length <= idx) return null;
  const n = Number(row[idx]);
  return Number.isFinite(n) ? n : null;
}

/** Parse Kraken `Ticker` JSON into a compact planning snap. */
export function parseKrakenTickerJson(
  raw: unknown,
  pair: string,
): KrakenTickerResult {
  if (raw === null || typeof raw !== "object") {
    return { ok: false, error: "invalid JSON" };
  }
  const rec = raw as Record<string, unknown>;
  const errors = rec.error;
  if (Array.isArray(errors) && errors.length > 0) {
    return { ok: false, error: errors.map(String).join("; ") };
  }
  const result = rec.result;
  if (result === null || typeof result !== "object") {
    return { ok: false, error: "missing result" };
  }
  const book =
    (result as Record<string, unknown>)[pair] ??
    Object.values(result as Record<string, unknown>)[0];
  if (book === null || typeof book !== "object") {
    return { ok: false, error: `no book for ${pair}` };
  }
  const b = book as Record<string, unknown>;
  const lastUsd = numAt(b.c, 0);
  if (lastUsd === null || lastUsd <= 0) {
    return { ok: false, error: "missing last price" };
  }
  const bidUsd = numAt(b.b, 0) ?? lastUsd;
  const askUsd = numAt(b.a, 0) ?? lastUsd;
  const vol24h = numAt(b.v, 1) ?? numAt(b.v, 0) ?? 0;
  return {
    ok: true,
    snap: {
      pair,
      lastUsd,
      bidUsd,
      askUsd,
      vol24h,
      fetchedAt: Date.now(),
    },
  };
}

export async function fetchKrakenTicker(
  pair: string = DEFAULT_KRAKEN_PLANNING_PAIR,
): Promise<KrakenTickerResult> {
  const q = encodeURIComponent(pair);
  return coalesce(`kraken-ticker:${pair}`, POLITE.dexTtlMs, async () => {
    try {
      const r = await politeFetch(`/kraken-ticker?pair=${q}`, { method: "GET" });
      if (!r.ok) {
        return { ok: false, error: `HTTP ${r.status}` };
      }
      const json: unknown = await r.json();
      return parseKrakenTickerJson(json, pair);
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "fetch failed" };
    }
  });
}

export function formatKrakenTickerLine(snap: KrakenTickerSnap): string {
  const t = new Date(snap.fetchedAt).toISOString().slice(11, 19);
  return `ETH ${snap.pair} last $${snap.lastUsd.toFixed(2)} · bid $${snap.bidUsd.toFixed(2)} · ask $${snap.askUsd.toFixed(2)} · ${t}Z`;
}