/**
 * DexScreener spot quote loader, TTL cache, and sessionStorage spot persistence.
 */
import type { TapeSide } from "../modules/tapePairs";
import { POLITE, politeFetch } from "./polite";
import {
  num,
  priceForSide,
  type DexPair,
  type TapeQuote,
} from "./tapeFeedFormat";

type DexCacheEntry = { at: number; pair: DexPair };
type SpotEntry = Omit<TapeQuote, "bars">;

const dexCache = new Map<string, DexCacheEntry>();
const dexFlight = new Map<string, Promise<DexPair>>();
const spotFlights = new Map<string, Promise<Record<string, SpotEntry>>>();
let activeSpotFlight: Promise<Record<string, SpotEntry>> | null = null;

const SPOT_KEY = "tape-spots:v1";

type SpotCacheRow = {
  at: number;
  spots: Record<string, SpotEntry & { observedAt?: number }>;
};

export function getCachedDex(pair: string): DexPair | undefined {
  const key = pair.toLowerCase();
  const hit = dexCache.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at >= POLITE.dexTtlMs) {
    dexCache.delete(key);
    return undefined;
  }
  return hit.pair;
}

export function getActiveSpotFlight(): Promise<Record<string, SpotEntry>> | null {
  return activeSpotFlight;
}

export async function loadDex(pair: string): Promise<DexPair> {
  const key = pair.toLowerCase();
  const hit = getCachedDex(key);
  if (hit) return hit;
  const pending = dexFlight.get(key);
  if (pending) return pending;
  const job = (async () => {
    const res = await politeFetch(`/tape-dex/latest/dex/pairs/pulsechain/${pair}`);
    if (!res.ok) throw new Error(`dex ${res.status}`);
    const body = (await res.json()) as { pair?: DexPair; pairs?: DexPair[] };
    const row = body.pair ?? body.pairs?.[0];
    if (!row) throw new Error("dex empty");
    dexCache.set(key, { at: Date.now(), pair: row });
    return row;
  })().finally(() => dexFlight.delete(key));
  dexFlight.set(key, job);
  return job;
}

export function spotFromDex(dex: DexPair, side: TapeSide): SpotEntry {
  return {
    priceUsd: priceForSide(dex, side),
    priceNative: num(dex.priceNative),
    change24: num(dex.priceChange?.h24),
    volume24: num(dex.volume?.h24),
    liquidityUsd: num(dex.liquidity?.usd),
  };
}

export async function loadTapeSpot(
  pair: string,
  side: TapeSide,
): Promise<SpotEntry> {
  return spotFromDex(await loadDex(pair), side);
}

/** Last-known spots for first paint — no empty tile strip while Dex loads. */
export function peekTapeSpots(): SpotCacheRow["spots"] | null {
  try {
    if (typeof sessionStorage === "undefined") return null;
    const raw = sessionStorage.getItem(SPOT_KEY);
    if (!raw) return null;
    const row = JSON.parse(raw) as SpotCacheRow;
    if (!row?.spots || typeof row.spots !== "object" || Array.isArray(row.spots)) return null;
    const now = Date.now();
    const valid: SpotCacheRow["spots"] = {};
    for (const [id, spot] of Object.entries(row.spots)) {
      const observedAt = spot?.observedAt ?? row.at;
      if (!Number.isFinite(observedAt) || observedAt > now || now - observedAt > 86_400_000) continue;
      if (spot?.priceUsd == null || !Number.isFinite(spot.priceUsd) || spot.priceUsd <= 0) continue;
      valid[id] = { ...spot, observedAt };
    }
    return Object.keys(valid).length ? valid : null;
  } catch {
    return null;
  }
}

function rememberTapeSpots(spots: Record<string, SpotEntry>): void {
  try {
    if (typeof sessionStorage === "undefined") return;
    const at = Date.now();
    const merged = peekTapeSpots() ?? {};
    for (const [id, spot] of Object.entries(spots)) {
      if (spot.priceUsd != null && spot.priceUsd > 0) merged[id] = { ...spot, observedAt: at };
    }
    sessionStorage.setItem(
      SPOT_KEY,
      JSON.stringify({ at, spots: merged } satisfies SpotCacheRow),
    );
  } catch {
    /* private mode / quota */
  }
}

function spotsKey(coins: readonly { id: string; pair: string; side: TapeSide }[]): string {
  return coins
    .map((c) => `${c.id}:${c.pair.toLowerCase()}:${c.side}`)
    .sort()
    .join("|");
}

/** One DexScreener call for every pair on the board. */
export async function loadTapeSpots(
  coins: readonly { id: string; pair: string; side: TapeSide }[],
): Promise<Record<string, SpotEntry>> {
  if (coins.length === 0) return {};
  const key = spotsKey(coins);
  const existing = spotFlights.get(key);
  if (existing) return existing;
  const job = fetchTapeSpots(coins).finally(() => {
    spotFlights.delete(key);
    if (activeSpotFlight === job) activeSpotFlight = null;
  });
  spotFlights.set(key, job);
  activeSpotFlight = job;
  return job;
}

async function fetchTapeSpots(
  coins: readonly { id: string; pair: string; side: TapeSide }[],
): Promise<Record<string, SpotEntry>> {
  const uniqueMap = new Map<string, string>();
  for (const c of coins) {
    const lower = c.pair.toLowerCase();
    if (!uniqueMap.has(lower)) uniqueMap.set(lower, c.pair);
  }
  const unique = [...uniqueMap.values()];
  if (unique.length === 0) return {};
  const res = await politeFetch(`/tape-dex/latest/dex/pairs/pulsechain/${unique.join(",")}`);
  if (!res.ok) throw new Error(`dex ${res.status}`);
  const body = (await res.json()) as { pair?: DexPair; pairs?: DexPair[] };
  const rows = body.pairs ?? (body.pair ? [body.pair] : []);
  const byPair = new Map<string, DexPair>();
  for (const row of rows) {
    const addr = (row as DexPair & { pairAddress?: string }).pairAddress?.toLowerCase();
    if (addr) byPair.set(addr, row);
  }
  if (byPair.size === 0 && rows.length === unique.length) {
    unique.forEach((pair, i) => {
      const row = rows[i];
      if (row) byPair.set(pair.toLowerCase(), row);
    });
  }
  const now = Date.now();
  for (const [addr, row] of byPair) dexCache.set(addr, { at: now, pair: row });
  const out: Record<string, SpotEntry> = {};
  for (const coin of coins) {
    const row = byPair.get(coin.pair.toLowerCase());
    if (row) {
      const spot = spotFromDex(row, coin.side);
      if (spot.priceUsd != null && spot.priceUsd > 0) out[coin.id] = spot;
    }
  }
  if (Object.keys(out).length) rememberTapeSpots(out);
  return out;
}
