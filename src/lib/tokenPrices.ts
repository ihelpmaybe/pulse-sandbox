/**
 * Single enrich path for wallet-watch USD hints — 9mm pools first, DexScreener gap-fill.
 */

import {
  fetchDexQuote,
  fetchDexQuotes,
  type DexScreenerQuote,
} from "./dexscreener";
import { fetchNineMmPriceUsdBatch } from "./nineMmPrices";

export type PriceEnrichSource = "auto" | "9mm" | "dex";

/** Warn when 9mm and Dex mid prices diverge more than this (percent). */
export const PRICE_SPREAD_WARN_PCT = 8;

export type PriceQuality = "ok" | "spread" | "single";

export type TokenUsdQuote = {
  priceUsd: number | null;
  priced: boolean;
  source: "9mm" | "dex" | null;
  /** When this desk observed the price during a refresh. */
  observedAt?: string;
  dex?: DexScreenerQuote;
  priceQuality?: PriceQuality;
  /** Present when both 9mm and Dex returned a price. */
  spreadPct?: number | null;
};

function midSpreadPct(a: number, b: number): number {
  const mid = (a + b) / 2;
  if (!Number.isFinite(mid) || mid <= 0) return 0;
  return (Math.abs(a - b) / mid) * 100;
}

async function attachSpreadFlags(
  map: Record<string, TokenUsdQuote>,
  addresses: string[],
): Promise<void> {
  await Promise.all(
    addresses.map(async (a) => {
      const row = map[a];
      if (!row?.priced || row.priceUsd == null) return;
      const nine =
        row.source === "9mm"
          ? row.priceUsd
          : (await fetchNineMmPriceUsdBatch([a]))[a] ?? null;
      const dex =
        row.source === "dex"
          ? row.priceUsd
          : row.dex?.priced
            ? row.dex.priceUsd
            : (await fetchDexQuote(a)).priceUsd;
      if (nine == null || dex == null) {
        row.priceQuality = "single";
        row.spreadPct = null;
        return;
      }
      const spread = midSpreadPct(nine, dex);
      row.spreadPct = spread;
      row.priceQuality =
        spread > PRICE_SPREAD_WARN_PCT ? "spread" : "ok";
    }),
  );
}

export type PriceEnrichResult = {
  map: Record<string, TokenUsdQuote>;
  /** Primary source used for this refresh. */
  label: "9mm" | "dex" | "9mm+dex";
};

export async function enrichTokenUsdQuotes(
  addresses: string[],
  mode: PriceEnrichSource,
  opts?: { compareSpread?: boolean },
): Promise<PriceEnrichResult> {
  const result = await loadQuotes(addresses, mode, opts);
  const observedAt = new Date().toISOString();
  for (const quote of Object.values(result.map)) {
    if (quote.priced) quote.observedAt = observedAt;
  }
  return result;
}

async function loadQuotes(
  addresses: string[],
  mode: PriceEnrichSource,
  opts?: { compareSpread?: boolean },
): Promise<PriceEnrichResult> {
  const uniq = [
    ...new Set(
      addresses
        .map((x) => x.trim().toLowerCase())
        .filter((x) => /^0x[a-f0-9]{40}$/.test(x)),
    ),
  ];
  const map: Record<string, TokenUsdQuote> = {};
  for (const a of uniq) {
    map[a] = { priceUsd: null, priced: false, source: null };
  }
  if (uniq.length === 0) return { map, label: "9mm" };

  if (mode === "dex") {
    const dexMap = await fetchDexQuotes(uniq);
    for (const a of uniq) {
      const dex = dexMap[a];
      if (!dex) continue;
      map[a] = {
        priceUsd: dex.priceUsd,
        priced: dex.priced,
        source: dex.priced ? "dex" : null,
        dex,
      };
    }
    if (opts?.compareSpread) await attachSpreadFlags(map, uniq);
    return { map, label: "dex" };
  }

  if (mode === "9mm") {
    const nine = await fetchNineMmPriceUsdBatch(uniq);
    for (const a of uniq) {
      const priceUsd = nine[a] ?? null;
      map[a] = {
        priceUsd,
        priced: priceUsd != null,
        source: priceUsd != null ? "9mm" : null,
      };
    }
    if (opts?.compareSpread) await attachSpreadFlags(map, uniq);
    return { map, label: "9mm" };
  }

  const nine = await fetchNineMmPriceUsdBatch(uniq);
  const gaps: string[] = [];
  for (const a of uniq) {
    const priceUsd = nine[a] ?? null;
    if (priceUsd != null) {
      map[a] = { priceUsd, priced: true, source: "9mm" };
    } else gaps.push(a);
  }

  if (gaps.length > 0) {
    const dexMap = await fetchDexQuotes(gaps);
    for (const a of gaps) {
      const dex = dexMap[a];
      if (!dex) continue;
      map[a] = {
        priceUsd: dex.priceUsd,
        priced: dex.priced,
        source: dex.priced ? "dex" : null,
        dex,
      };
    }
    if (opts?.compareSpread) await attachSpreadFlags(map, uniq);
    return { map, label: "9mm+dex" };
  }

  if (opts?.compareSpread) await attachSpreadFlags(map, uniq);
  return { map, label: "9mm" };
}
