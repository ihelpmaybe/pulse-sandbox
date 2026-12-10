/**
 * DexScreener public API — PulseChain (chainId 369 / "pulsechain"). No API key.
 * CORS: Access-Control-Allow-Origin * (browser OK — no desk proxy required).
 */

import { mapLimit, POLITE, politeFetch } from "./polite";

const API = "https://api.dexscreener.com";
const TTL_MS = POLITE.dexTtlMs;

export const DEX_PULSE_CHAIN_ID = 369;

const cache = new Map<string, { at: number; q: DexScreenerQuote }>();

export type DexScreenerQuote = {
  priceUsd: number | null;
  liquidityUsd: number;
  /** DexScreener pair priceChange.h24 — percent, may be null. */
  change24hPct: number | null;
  pairAddress: string | null;
  dexId: string | null;
  quoteSymbol: string | null;
  baseSymbol: string | null;
  pairUrl: string | null;
  priced: boolean;
  reason: string | null;
};

function emptyQuote(reason: string): DexScreenerQuote {
  return {
    priceUsd: null,
    liquidityUsd: 0,
    change24hPct: null,
    pairAddress: null,
    dexId: null,
    quoteSymbol: null,
    baseSymbol: null,
    pairUrl: null,
    priced: false,
    reason,
  };
}

function isPulseChain(chainId: unknown): boolean {
  const s = String(chainId ?? "").toLowerCase();
  return s === "pulsechain" || s === "369";
}

type DexPair = {
  chainId?: string | number;
  pairAddress?: string;
  dexId?: string;
  priceUsd?: string;
  /** Quote tokens per one base — used to invert USD when our token is the quote. */
  priceNative?: string;
  priceChange?: { h24?: number; h6?: number; h1?: number; m5?: number };
  liquidity?: { usd?: number };
  baseToken?: { address?: string; symbol?: string };
  quoteToken?: { address?: string; symbol?: string };
};

function pairUrl(pairAddress: string | null): string | null {
  if (!pairAddress) return null;
  return `https://dexscreener.com/pulsechain/${pairAddress}`;
}

/** WPLS — native PLS has no token page; charts use wrapped. */
const WPLS = "0xA1077a294dDE1B09bB078844df40758a5D0f9a27";

function resolveTokenAddr(tokenAddress: string): string | null {
  const a = tokenAddress.trim().toLowerCase();
  if (!a || a === "0x0" || /^0x0{40}$/.test(a)) return WPLS.toLowerCase();
  if (!/^0x[a-f0-9]{40}$/.test(a)) return null;
  return a;
}

/** Token overview (many pairs). Prefer resolveDexScreenerChartUrl for logo clicks. */
export function dexScreenerTokenUrl(tokenAddress: string): string {
  const a = resolveTokenAddr(tokenAddress);
  if (!a) return "https://dexscreener.com/pulsechain";
  return `https://dexscreener.com/pulsechain/${a}`;
}

/**
 * One chart: highest-liquidity PulseChain pair for this token (base or quote).
 * Falls back to the token page when DexScreener has no pair yet.
 */
export async function resolveDexScreenerChartUrl(
  tokenAddress: string,
): Promise<string> {
  const fallback = dexScreenerTokenUrl(tokenAddress);
  const a = resolveTokenAddr(tokenAddress);
  if (!a) return fallback;

  // Reuse priced cache when it already has a pair URL.
  const hit = cache.get(a);
  if (hit && Date.now() - hit.at < TTL_MS && hit.q.pairUrl) {
    return hit.q.pairUrl;
  }

  try {
    const url = `${API}/latest/dex/tokens/${a}`;
    const res = await politeFetch(url, { signal: AbortSignal.timeout(8_000) });
    if (!res.ok) return fallback;
    const body = (await res.json()) as { pairs?: DexPair[] };
    let bestAddr: string | null = null;
    let bestLiq = -1;
    for (const p of body.pairs ?? []) {
      if (!isPulseChain(p.chainId)) continue;
      const base = (p.baseToken?.address ?? "").toLowerCase();
      const quote = (p.quoteToken?.address ?? "").toLowerCase();
      if (base !== a && quote !== a) continue;
      const liq = Number(p.liquidity?.usd) || 0;
      const pa = p.pairAddress ?? null;
      if (!pa) continue;
      if (liq > bestLiq) {
        bestLiq = liq;
        bestAddr = pa;
      }
    }
    return pairUrl(bestAddr) ?? fallback;
  } catch {
    return fallback;
  }
}

/** Logo click — open the top liquid pair chart, not the multi-pair token list. */
export function openDexScreenerToken(tokenAddress: string): void {
  void resolveDexScreenerChartUrl(tokenAddress).then((url) => {
    window.open(url, "_blank", "noopener,noreferrer");
  });
}

export async function fetchDexQuote(
  tokenAddress: string,
): Promise<DexScreenerQuote> {
  const a = tokenAddress.trim().toLowerCase();
  if (!/^0x[a-f0-9]{40}$/.test(a)) return emptyQuote("bad_address");

  const hit = cache.get(a);
  const now = Date.now();
  if (hit && now - hit.at < TTL_MS) return hit.q;

  try {
    const url = `${API}/latest/dex/tokens/${a}`;
    const res = await politeFetch(url, { signal: AbortSignal.timeout(8_000) });
    if (!res.ok) {
      const q = emptyQuote(
        res.status === 429 ? "rate_limited" : `fetch_failed_${res.status}`,
      );
      cache.set(a, { at: now, q });
      return q;
    }
    const body = (await res.json()) as { pairs?: DexPair[] };
    let best: DexScreenerQuote | null = null;

    for (const p of body.pairs ?? []) {
      if (!isPulseChain(p.chainId)) continue;
      const base = (p.baseToken?.address ?? "").toLowerCase();
      const quote = (p.quoteToken?.address ?? "").toLowerCase();
      if (base !== a && quote !== a) continue;
      const raw = Number(p.priceUsd);
      if (!Number.isFinite(raw) || raw <= 0) continue;
      // DexScreener priceUsd is always the *base* token.
      let usd = raw;
      const isBase = base === a;
      if (!isBase) {
        const native = Number(p.priceNative);
        if (!Number.isFinite(native) || native <= 0) continue;
        usd = raw / native;
      }
      const liq = Number(p.liquidity?.usd) || 0;
      const ch = Number(p.priceChange?.h24);
      const candidate: DexScreenerQuote = {
        priceUsd: usd,
        liquidityUsd: liq,
        // 24h % is a base-token field — do not paste onto quote side.
        change24hPct: isBase && Number.isFinite(ch) ? ch : null,
        pairAddress: p.pairAddress ?? null,
        dexId: p.dexId ?? null,
        quoteSymbol: p.quoteToken?.symbol ?? null,
        baseSymbol: p.baseToken?.symbol ?? null,
        pairUrl: pairUrl(p.pairAddress ?? null),
        priced: true,
        reason: null,
      };
      if (!best || liq > best.liquidityUsd) best = candidate;
    }

    if (!best) {
      const q = emptyQuote("no_pulse_pair");
      cache.set(a, { at: now, q });
      return q;
    }

    cache.set(a, { at: now, q: best });
    return best;
  } catch {
    const q = emptyQuote("error");
    cache.set(a, { at: now, q });
    return q;
  }
}

export async function fetchDexQuotes(
  addresses: string[],
): Promise<Record<string, DexScreenerQuote>> {
  const uniq = [
    ...new Set(
      addresses.map((x) => x.trim().toLowerCase()).filter((x) => /^0x[a-f0-9]{40}$/.test(x)),
    ),
  ];
  const out: Record<string, DexScreenerQuote> = {};
  await mapLimit(uniq, POLITE.dexConcurrency, async (addr) => {
    out[addr] = await fetchDexQuote(addr);
  });
  return out;
}

export function fmtUsd(n: number | null, digits = 2): string {
  if (n === null || !Number.isFinite(n)) return "—";
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  if (n >= 1) return `$${n.toLocaleString(undefined, { maximumFractionDigits: digits })}`;
  if (n >= 0.0001) return `$${n.toPrecision(3)}`;
  return "<$0.0001";
}