/**
 * Token USD hints from data.9mm.pro pool-derived prices (PulseChain 369).
 * GET /v1/chains/369/prices?tokens=0x…,0x…
 */

import { coalesce, POLITE, politeFetch } from "./polite";

const API = "https://data.9mm.pro/v1/chains/369/prices";

type NineMmPricesBody = {
  data?: Record<string, { priceUsd?: string }>;
};

export async function fetchNineMmPriceUsd(
  tokenAddress: string,
): Promise<number | null> {
  const a = tokenAddress.trim().toLowerCase();
  if (!/^0x[a-f0-9]{40}$/.test(a)) return null;
  const m = await fetchNineMmPriceUsdBatch([a]);
  return m[a] ?? null;
}

export async function fetchNineMmPriceUsdBatch(
  addresses: string[],
): Promise<Record<string, number | null>> {
  const uniq = [
    ...new Set(
      addresses
        .map((x) => x.trim().toLowerCase())
        .filter((x) => /^0x[a-f0-9]{40}$/.test(x)),
    ),
  ];
  const out: Record<string, number | null> = {};
  if (uniq.length === 0) return out;

  const key = `9mm-prices:${[...uniq].sort().join(",")}`;
  const batch = await coalesce(key, POLITE.dexTtlMs, async () => {
    const qs = uniq.map((t) => encodeURIComponent(t)).join("%2C");
    const empty: Record<string, number | null> = {};
    for (const a of uniq) empty[a] = null;
    try {
      const url = `${API}?tokens=${qs}`;
      const res = await politeFetch(url, {
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) return empty;
      const body = (await res.json()) as NineMmPricesBody;
      const filled: Record<string, number | null> = {};
      for (const a of uniq) {
        const row = body.data?.[a];
        const n = row?.priceUsd != null ? Number(row.priceUsd) : NaN;
        filled[a] = Number.isFinite(n) && n > 0 ? n : null;
      }
      return filled;
    } catch {
      return empty;
    }
  });

  for (const a of uniq) out[a] = batch[a] ?? null;
  return out;
}
