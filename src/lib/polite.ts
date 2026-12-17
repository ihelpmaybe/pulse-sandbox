/**
 * Be nice to public RPCs / APIs — coalesce, TTL cache, concurrency caps.
 * Desk is a lab, not a scraper. One engine — do not fork a second limiter.
 *
 * Budgets: RPC inflight 4 · per host 10 calls / 60s · `mapLimit` takes the
 * caller’s parallelism (workers = min(limit, items)).
 */

type CacheEntry<T> = { at: number; value: T };

const CACHE_MAX_ENTRIES = 500;
const LAST_AT_MAX_ENTRIES = 200;
const HOST_BUDGET_MAX_HOSTS = 200;

const cache = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
const lastAt = new Map<string, number>();

let rpcSlots = 0;
const RPC_MAX_INFLIGHT = 4;
const rpcWait: Array<() => void> = [];

/** Per HTTPS RPC host — rolling 60s window (tab-local). */
export const RPC_HOST_WINDOW_MS = 60_000;
export const RPC_HOST_MAX_PER_WINDOW = 10;
const hostCallTimes = new Map<string, number[]>();

let statsCacheHit = 0;
let statsCacheMiss = 0;
let statsInflightJoin = 0;
let statsHostWait = 0;

export type PoliteStats = {
  cacheHit: number;
  cacheMiss: number;
  inflightJoin: number;
  hostWait: number;
  hint: string;
};

export function politeStats(): PoliteStats {
  const t = statsCacheHit + statsCacheMiss;
  const pct = t > 0 ? Math.round((statsCacheHit / t) * 100) : 0;
  return {
    cacheHit: statsCacheHit,
    cacheMiss: statsCacheMiss,
    inflightJoin: statsInflightJoin,
    hostWait: statsHostWait,
    hint: t > 0 ? `cache ${statsCacheHit}h/${statsCacheMiss}m · ${pct}% hit` : "cache idle",
  };
}

/** Dev: localStorage `POLITE_DEBUG=1` logs hint after coalesced reads. */
export function maybeLogPoliteStats(where: string): void {
  try {
    if (
      typeof localStorage === "undefined" ||
      localStorage.getItem("POLITE_DEBUG") !== "1"
    ) {
      return;
    }
    const s = politeStats();
    if (s.cacheHit + s.cacheMiss > 0) {
      console.debug(`[polite:${where}] ${s.hint}`);
    }
  } catch {
    /* ignore */
  }
}

function rpcHostFromUrl(rpcUrl: string): string {
  try {
    return new URL(rpcUrl).host;
  } catch {
    return rpcUrl;
  }
}

/** Wait until host is under budget (thin — avoids stampeding one RPC). */
export async function waitRpcHostBudget(rpcUrl: string): Promise<void> {
  const host = rpcHostFromUrl(rpcUrl);
  for (;;) {
    const now = Date.now();
    let times = hostCallTimes.get(host) ?? [];
    times = times.filter((t) => t <= now && now - t < RPC_HOST_WINDOW_MS);
    if (times.length < RPC_HOST_MAX_PER_WINDOW) {
      times.push(now);
      hostCallTimes.set(host, times);
      if (hostCallTimes.size > HOST_BUDGET_MAX_HOSTS) {
        for (const [k, list] of hostCallTimes) {
          const live = list.filter((t) => t <= now && now - t < RPC_HOST_WINDOW_MS);
          if (live.length === 0) hostCallTimes.delete(k);
          else hostCallTimes.set(k, live);
        }
      }
      return;
    }
    hostCallTimes.set(host, times);
    statsHostWait += 1;
    const oldest = times[0]!;
    const wait = RPC_HOST_WINDOW_MS - (now - oldest) + 50;
    await sleep(Math.min(Math.max(wait, 200), RPC_HOST_WINDOW_MS));
  }
}

/**
 * Smoke/test only — pack the rolling window so the next waitRpcHostBudget
 * must hostWait (does not sleep). Process exit abandons any later waiter.
 */
export function fillRpcHostBudgetForTest(rpcUrl: string): void {
  const host = rpcHostFromUrl(rpcUrl);
  const now = Date.now();
  hostCallTimes.set(
    host,
    Array.from({ length: RPC_HOST_MAX_PER_WINDOW }, () => now),
  );
}

export const POLITE = {
  /** Default TTL for eth_call / balance-style reads */
  rpcTtlMs: 8_000,
  /** Desk Reach server + client */
  reachTtlMs: 90_000,
  reachMinClientMs: 20_000,
  /** Watcher / Blockscout / Dex */
  watchPollMs: 90_000,
  blockscoutTtlMs: 45_000,
  dexTtlMs: 120_000,
  /** Manual quote buttons */
  quoteMinMs: 2_500,
  /** Probe fan-out */
  reachConcurrency: 3,
  dexConcurrency: 2,
  balanceConcurrency: 3,
} as const;

export function cacheGet<T>(key: string, ttlMs: number): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  const age = Date.now() - hit.at;
  if (age < 0 || age > ttlMs) {
    cache.delete(key);
    return undefined;
  }
  return hit.value as T;
}

/** Age of a live cache entry (ms), or null if missing/expired. */
export function cacheAgeMs(key: string, ttlMs: number): number | null {
  const hit = cache.get(key);
  if (!hit) return null;
  const age = Date.now() - hit.at;
  if (age < 0 || age > ttlMs) {
    cache.delete(key);
    return null;
  }
  return age;
}

/** Dev: localStorage `POLITE_DEBUG=1`. */
export function isPoliteDebug(): boolean {
  try {
    return (
      typeof localStorage !== "undefined" &&
      localStorage.getItem("POLITE_DEBUG") === "1"
    );
  } catch {
    return false;
  }
}

export function cacheSet<T>(key: string, value: T): void {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, { at: Date.now(), value });
  while (cache.size > CACHE_MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    cache.delete(oldestKey);
  }
}

/** Drop expired + optional prefix clear (tests / hard refresh). */
export function cacheClear(prefix?: string): void {
  if (!prefix) {
    cache.clear();
    return;
  }
  for (const k of cache.keys()) {
    if (k.startsWith(prefix)) cache.delete(k);
  }
}

/**
 * One in-flight promise per key; optional TTL return of last good value.
 */
export async function coalesce<T>(
  key: string,
  ttlMs: number,
  run: () => Promise<T>,
  shouldCache?: (value: T) => boolean,
): Promise<T> {
  const cached = cacheGet<T>(key, ttlMs);
  if (cached !== undefined) {
    statsCacheHit += 1;
    return cached;
  }
  statsCacheMiss += 1;

  const pending = inflight.get(key) as Promise<T> | undefined;
  if (pending) {
    statsInflightJoin += 1;
    return pending;
  }

  const p = Promise.resolve()
    .then(run)
    .then((value) => {
      if (!shouldCache || shouldCache(value)) {
        cacheSet(key, value);
      }
      return value;
    })
    .finally(() => {
      if (inflight.get(key) === p) inflight.delete(key);
    });
  inflight.set(key, p);
  return p;
}

/** Min gap between calls for a key (returns false if too soon). */
export function allowNow(key: string, minMs: number): boolean {
  const prev = lastAt.get(key) ?? 0;
  const now = Date.now();
  if (now >= prev && now - prev < minMs) return false;
  if (lastAt.has(key)) lastAt.delete(key);
  lastAt.set(key, now);
  while (lastAt.size > LAST_AT_MAX_ENTRIES) {
    const oldestKey = lastAt.keys().next().value;
    if (oldestKey === undefined) break;
    lastAt.delete(oldestKey);
  }
  return true;
}

export function msUntilAllowed(key: string, minMs: number): number {
  const prev = lastAt.get(key) ?? 0;
  const elapsed = Date.now() - prev;
  if (elapsed < 0) return 0;
  return Math.max(0, minMs - elapsed);
}

async function takeRpcSlot(): Promise<void> {
  if (rpcSlots < RPC_MAX_INFLIGHT) {
    rpcSlots += 1;
    return;
  }
  await new Promise<void>((resolve) => rpcWait.push(resolve));
}

function releaseRpcSlot(): void {
  const next = rpcWait.shift();
  if (next) next();
  else rpcSlots -= 1;
}

/** Cap concurrent RPC proxy posts from this tab. */
export async function withRpcSlot<T>(run: () => Promise<T>): Promise<T> {
  await takeRpcSlot();
  try {
    return await run();
  } finally {
    releaseRpcSlot();
  }
}

/** Run async work with max parallelism. */
export async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) return [];
  const out = new Array<R>(items.length);
  let i = 0;
  const workers = Math.min(Math.max(1, limit), items.length);
  await Promise.all(
    Array.from({ length: workers }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx], idx);
      }
    }),
  );
  return out;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

const DEFAULT_FETCH_RETRIES = 2;

export function retryAfterMs(res: Response, attempt: number): number {
  const raw = res.headers.get("retry-after")?.trim();
  if (raw && /^\d+$/.test(raw)) return Number(raw) * 1000;
  if (raw && /^[A-Za-z]{3}/.test(raw)) {
    const deadline = Date.parse(raw);
    if (Number.isFinite(deadline)) return Math.max(0, deadline - Date.now());
  }
  return Math.min(30_000, 1500 * 2 ** attempt);
}

/** Fetch with light 429 backoff — for public JSON APIs (Blockscout, Dex, quotes). */
export async function politeFetch(
  input: RequestInfo | URL,
  init?: RequestInit & { max429Retries?: number },
): Promise<Response> {
  const max = init?.max429Retries ?? DEFAULT_FETCH_RETRIES;
  for (let attempt = 0; ; attempt += 1) {
    const res = await fetch(input, init);
    if (res.status !== 429 || attempt >= max) return res;
    const delay = retryAfterMs(res, attempt);
    if (delay > 60_000) return res;
    await sleep(delay);
  }
}

/** Shared cool-down for venue Quote buttons. */
export function gateQuote(venue: string): string | null {
  if (allowNow(`quote:${venue}`, POLITE.quoteMinMs)) return null;
  const s = quoteCooldownSec(venue);
  return `slow down — wait ${s}s (${venue})`;
}

/** Seconds left on quote mash gate (0 = allowed). Does not consume. */
export function quoteCooldownSec(venue: string): number {
  return Math.ceil(msUntilAllowed(`quote:${venue}`, POLITE.quoteMinMs) / 1000);
}
