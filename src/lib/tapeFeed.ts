/**
 * Tape quotes: DexScreener pair (price, 24h) + GeckoTerminal OHLC (line/candle).
 * Public read APIs. No key.
 */
import type { TapeSide } from "../modules/tapePairs";

export type TapeBar = { t: number; o: number; h: number; l: number; c: number };

export type TapeQuote = {
  priceUsd: number | null;
  priceNative: number | null;
  change24: number | null;
  volume24: number | null;
  liquidityUsd: number | null;
  bars: TapeBar[];
  error?: string;
};

export type TapeFrame = "hour" | "day" | "month" | "quarter" | "half" | "year" | "atl";
export type TapeQuoteUnit = "usd" | "pls";

type DexPair = {
  priceUsd?: string;
  priceNative?: string;
  priceChange?: { h24?: number };
  volume?: { h24?: number };
  liquidity?: { usd?: number };
};

const dexCache = new Map<string, DexPair>();
const dexFlight = new Map<string, Promise<DexPair>>();
const barCache = new Map<string, TapeBar[]>();
const barFlight = new Map<string, Promise<TapeBar[]>>();

function num(v: unknown): number | null {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

export function priceForSide(pair: DexPair, side: TapeSide): number | null {
  const base = num(pair.priceUsd);
  if (base == null) return null;
  if (side === "base") return base;
  const native = num(pair.priceNative);
  if (native == null || native === 0) return null;
  return base / native;
}

export function formatTapePrice(n: number): string {
  if (n >= 1000) return `$ ${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  if (n >= 1) return `$ ${n.toFixed(2)}`;
  if (n >= 0.01) return `$ ${n.toFixed(4)}`;
  if (n >= 0.0001) return `$ ${n.toFixed(6).replace(/0+$/, "").replace(/\.$/, "")}`;
  const s = n.toFixed(7).replace(/0+$/, "").replace(/\.$/, "");
  return `$ ${s}`;
}

/** Change across the loaded chart window (first open → last close). */
export function rangeChangePct(bars: TapeBar[]): number | null {
  if (bars.length < 2) return null;
  const open = bars[0].o || bars[0].c;
  const close = bars[bars.length - 1].c;
  if (!(open > 0) || !Number.isFinite(close)) return null;
  const hi = Math.max(...bars.map((b) => b.h));
  const lo = Math.min(...bars.map((b) => b.l));
  const span = hi - lo;
  /* Flat / stub OHLC (e.g. PRVX atl stuck at 0.0) — hide until real range */
  if (!(span > 0) || span / open < 0.0005) {
    if (Math.abs(close - open) / open < 0.0005) return null;
  }
  return ((close - open) / open) * 100;
}

export function seriesLow(bars: TapeBar[]): { price: number; t: number } | null {
  if (!bars.length) return null;
  let best = bars[0];
  for (const b of bars) {
    if (b.l < best.l) best = b;
  }
  return { price: best.l, t: best.t };
}

export function formatTapeQuote(n: number, unit: TapeQuoteUnit): string {
  if (unit === "usd") return formatTapePrice(n);
  if (n >= 1000) return `${n.toLocaleString(undefined, { maximumFractionDigits: 0 })} PLS`;
  if (n >= 1) return `${n.toFixed(2)} PLS`;
  return `${n.toPrecision(3)} PLS`;
}

export function chartSpec(frame: TapeFrame): { hourly: boolean; limit: number } {
  switch (frame) {
    case "hour":
      return { hourly: true, limit: 24 };
    case "month":
      return { hourly: true, limit: 168 };
    case "day":
      return { hourly: false, limit: 30 };
    case "quarter":
      return { hourly: false, limit: 90 };
    case "half":
      return { hourly: false, limit: 180 };
    case "year":
      return { hourly: false, limit: 365 };
    case "atl":
      return { hourly: false, limit: 1000 };
  }
}

async function loadDex(pair: string): Promise<DexPair> {
  const key = pair.toLowerCase();
  const hit = dexCache.get(key);
  if (hit) return hit;
  const pending = dexFlight.get(key);
  if (pending) return pending;
  const job = (async () => {
    const res = await fetch(`/tape-dex/latest/dex/pairs/pulsechain/${pair}`);
    if (!res.ok) throw new Error(`dex ${res.status}`);
    const body = (await res.json()) as { pair?: DexPair; pairs?: DexPair[] };
    const row = body.pair ?? body.pairs?.[0];
    if (!row) throw new Error("dex empty");
    dexCache.set(key, row);
    return row;
  })().finally(() => dexFlight.delete(key));
  dexFlight.set(key, job);
  return job;
}

function parseOhlcv(body: unknown): TapeBar[] {
  const list = (
    body as { data?: { attributes?: { ohlcv_list?: number[][] } } }
  ).data?.attributes?.ohlcv_list;
  if (!Array.isArray(list)) return [];
  const bars: TapeBar[] = [];
  for (const row of list) {
    if (!Array.isArray(row) || row.length < 5) continue;
    const t = row[0];
    const o = row[1];
    const h = row[2];
    const l = row[3];
    const c = row[4];
    if (![t, o, h, l, c].every((n) => typeof n === "number" && Number.isFinite(n))) {
      continue;
    }
    bars.push({ t, o, h, l, c });
  }
  bars.sort((a, b) => a.t - b.t);
  return bars;
}

async function ohlcv(pair: string, frame: TapeFrame, token: TapeSide): Promise<TapeBar[]> {
  const key = `${pair.toLowerCase()}|${frame}|${token}`;
  const hit = barCache.get(key);
  if (hit) return hit;
  const pending = barFlight.get(key);
  if (pending) return pending;
  const spec = chartSpec(frame);
  const path = spec.hourly ? "hour" : "day";
  const limit = spec.limit;
  const url =
    `/tape-gecko/api/v2/networks/pulsechain/pools/${pair}` +
    `/ohlcv/${path}?aggregate=1&limit=${limit}&currency=usd&token=${token}`;
  const job = (async () => {
    let res = await fetch(url, { headers: { accept: "application/json" } });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 600));
      res = await fetch(url, { headers: { accept: "application/json" } });
    }
    if (res.status === 429) throw new Error("chart busy");
    if (!res.ok) throw new Error(`chart ${res.status}`);
    const bars = parseOhlcv(await res.json());
    barCache.set(key, bars);
    return bars;
  })().finally(() => barFlight.delete(key));
  barFlight.set(key, job);
  return job;
}

/** Pick the OHLC side whose last close matches the USD price we show. */
function barsMatch(bars: TapeBar[], price: number | null): boolean {
  const last = bars[bars.length - 1]?.c;
  if (last == null || price == null || price <= 0) return bars.length > 0;
  const ratio = last / price;
  return ratio > 0.4 && ratio < 2.5;
}

function spotFromDex(dex: DexPair, side: TapeSide): Omit<TapeQuote, "bars"> {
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
): Promise<Omit<TapeQuote, "bars">> {
  return spotFromDex(await loadDex(pair), side);
}

let spotFlight: Promise<Record<string, Omit<TapeQuote, "bars">>> | null = null;

const SPOT_KEY = "tape-spots:v1";

type SpotCacheRow = {
  at: number;
  spots: Record<string, Omit<TapeQuote, "bars">>;
};

/** Last-known spots for first paint — no empty tile strip while Dex loads. */
export function peekTapeSpots(): Record<string, Omit<TapeQuote, "bars">> | null {
  try {
    if (typeof sessionStorage === "undefined") return null;
    const raw = sessionStorage.getItem(SPOT_KEY);
    if (!raw) return null;
    const row = JSON.parse(raw) as SpotCacheRow;
    if (!row?.spots || typeof row.spots !== "object") return null;
    if (Date.now() - (row.at ?? 0) > 86_400_000) return null;
    return row.spots;
  } catch {
    return null;
  }
}

function rememberTapeSpots(spots: Record<string, Omit<TapeQuote, "bars">>): void {
  try {
    if (typeof sessionStorage === "undefined") return;
    sessionStorage.setItem(
      SPOT_KEY,
      JSON.stringify({ at: Date.now(), spots } satisfies SpotCacheRow),
    );
  } catch {
    /* private mode / quota */
  }
}

/** One DexScreener call for every pair on the board. */
export async function loadTapeSpots(
  coins: readonly { id: string; pair: string; side: TapeSide }[],
): Promise<Record<string, Omit<TapeQuote, "bars">>> {
  if (spotFlight) return spotFlight;
  spotFlight = fetchTapeSpots(coins).finally(() => {
    spotFlight = null;
  });
  return spotFlight;
}

async function fetchTapeSpots(
  coins: readonly { id: string; pair: string; side: TapeSide }[],
): Promise<Record<string, Omit<TapeQuote, "bars">>> {
  const unique = [...new Set(coins.map((c) => c.pair))];
  const res = await fetch(`/tape-dex/latest/dex/pairs/pulsechain/${unique.join(",")}`);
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
  for (const [addr, row] of byPair) dexCache.set(addr, row);
  const out: Record<string, Omit<TapeQuote, "bars">> = {};
  for (const coin of coins) {
    const row = byPair.get(coin.pair.toLowerCase());
    if (row) out[coin.id] = spotFromDex(row, coin.side);
  }
  if (Object.keys(out).length) rememberTapeSpots(out);
  return out;
}

export async function loadTapeQuote(
  pair: string,
  side: TapeSide,
  frame: TapeFrame,
): Promise<TapeQuote> {
  const dex = await loadDex(pair);
  const priceUsd = priceForSide(dex, side);
  const quote: TapeQuote = {
    priceUsd,
    priceNative: num(dex.priceNative),
    change24: num(dex.priceChange?.h24),
    volume24: num(dex.volume?.h24),
    liquidityUsd: num(dex.liquidity?.usd),
    bars: [],
  };
  try {
    let bars = await ohlcv(pair, frame, side);
    if (!barsMatch(bars, priceUsd)) {
      const flip: TapeSide = side === "base" ? "quote" : "base";
      const other = await ohlcv(pair, frame, flip);
      if (barsMatch(other, priceUsd)) bars = other;
    }
    quote.bars = bars;
  } catch (err) {
    quote.error = err instanceof Error ? err.message : "chart failed";
  }
  return quote;
}

const GRAPH = "https://graph.pulsechain.com/subgraphs/name/pulsechain/pulsex";

function closesToBars(rows: { t: number; c: number }[]): TapeBar[] {
  const asc = [...rows].filter((r) => r.c > 0).sort((a, b) => a.t - b.t);
  return asc.map((row, i) => {
    const prev = i > 0 ? asc[i - 1].c : row.c;
    return {
      t: row.t,
      o: prev,
      h: Math.max(prev, row.c),
      l: Math.min(prev, row.c),
      c: row.c,
    };
  });
}

type ChartCoin = {
  id: string;
  token: string;
  pair: string;
  chartPair?: string;
  tokenIs0: boolean;
  wplsQuoted?: boolean;
};

const CHART_MS = 600_000;
const chartMem = new Map<string, { at: number; data: Record<string, TapeBar[]> }>();
const chartFlight = new Map<string, Promise<Record<string, TapeBar[]>>>();

function dayPoints(rows: unknown): { t: number; c: number }[] {
  return (rows as { date: number; priceUSD: string }[] | undefined)?.map((row) => ({
    t: row.date,
    c: Number(row.priceUSD),
  })) ?? [];
}

function hourPoints(rows: unknown, tokenIs0: boolean): { t: number; c: number }[] {
  const points: { t: number; c: number }[] = [];
  for (const row of (rows as { hourStartUnix: number; reserve0: string; reserve1: string }[] | undefined) ?? []) {
    const r0 = Number(row.reserve0);
    const r1 = Number(row.reserve1);
    if (!(r0 > 0) || !(r1 > 0)) continue;
    points.push({ t: row.hourStartUnix, c: tokenIs0 ? r1 / r0 : r0 / r1 });
  }
  return points;
}

function quoteInUsd(
  points: { t: number; c: number }[],
  pls: { t: number; c: number }[],
): { t: number; c: number }[] {
  if (points.length === 0 || pls.length < 2) return points;
  const scale = [...pls].sort((a, b) => a.t - b.t);
  let i = 0;
  return [...points]
    .sort((a, b) => a.t - b.t)
    .map((p) => {
      while (i + 1 < scale.length && scale[i + 1].t <= p.t) i += 1;
      const px = scale[i].t <= p.t ? scale[i].c : scale[0].c;
      return { t: p.t, c: p.c * px };
    });
}

const chartKey = (frame: TapeFrame) => `v3-ohlc:${frame}`;

export function peekTapeCharts(frame: TapeFrame): Record<string, TapeBar[]> | null {
  const hit = chartMem.get(chartKey(frame));
  if (hit && Date.now() - hit.at < CHART_MS) return hit.data;
  try {
    if (typeof sessionStorage === "undefined") return null;
    const raw = sessionStorage.getItem(`tape-charts:${chartKey(frame)}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at: number; data: Record<string, TapeBar[]> };
    if (!parsed?.data || Date.now() - parsed.at > CHART_MS) return null;
    chartMem.set(chartKey(frame), parsed);
    return parsed.data;
  } catch {
    return null;
  }
}

function storeCharts(frame: TapeFrame, data: Record<string, TapeBar[]>) {
  const row = { at: Date.now(), data };
  chartMem.set(chartKey(frame), row);
  try {
    sessionStorage.setItem(`tape-charts:${chartKey(frame)}`, JSON.stringify(row));
  } catch {
    /* ignore quota */
  }
}

async function geckoOhlcv(
  pair: string,
  path: "hour" | "day",
  limit: number,
  token: TapeSide = "base",
): Promise<TapeBar[]> {
  const url =
    `/tape-gecko/api/v2/networks/pulsechain/pools/${pair}` +
    `/ohlcv/${path}?aggregate=1&limit=${limit}&currency=usd&token=${token}`;
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (res.status === 429) {
    await new Promise((r) => setTimeout(r, 700));
    const retry = await fetch(url, { headers: { accept: "application/json" } });
    if (!retry.ok) return [];
    return parseOhlcv(await retry.json());
  }
  if (!res.ok) return [];
  return parseOhlcv(await res.json());
}

/** Real H/L from Gecko — subgraph day series only has closes. */
async function preferGeckoOhlc(
  coins: readonly ChartCoin[],
  path: "hour" | "day",
  limit: number,
  out: Record<string, TapeBar[]>,
): Promise<void> {
  // PLS first (featured), then the rest — sequential to dodge 429.
  const ordered = [...coins].sort((a, b) => Number(b.id === "pls") - Number(a.id === "pls"));
  let misses = 0;
  for (const coin of ordered) {
    const side: TapeSide = coin.tokenIs0 ? "base" : "quote";
    let bars = await geckoOhlcv(coin.pair, path, limit, side);
    if (bars.length < 2) {
      const flip: TapeSide = side === "base" ? "quote" : "base";
      bars = await geckoOhlcv(coin.pair, path, limit, flip);
    }
    if (bars.length >= 2) {
      out[coin.id] = bars;
      misses = 0;
    } else {
      misses += 1;
      if (misses >= 2) break;
    }
    await new Promise((r) => setTimeout(r, 280));
  }
}

async function fetchTapeCharts(
  coins: readonly ChartCoin[],
  frame: TapeFrame,
): Promise<Record<string, TapeBar[]>> {
  const { hourly, limit } = chartSpec(frame);
  const hours = hourly
    ? coins
        .map((c) => {
          const pair = (c.chartPair ?? c.pair).toLowerCase();
          return `${c.id}H: pairHourDatas(first: ${limit}, orderBy: hourStartUnix, orderDirection: desc, where: {pair: "${pair}"}) { hourStartUnix reserve0 reserve1 }`;
        })
        .join("\n")
    : coins
        .map(
          (c) =>
            `${c.id}D: tokenDayDatas(first: ${limit}, orderBy: date, orderDirection: desc, where: {token: "${c.token.toLowerCase()}"}) { date priceUSD }`,
        )
        .join("\n");
  const res = await fetch(GRAPH, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: `query { ${hours} }` }),
  });
  if (!res.ok) throw new Error(`chart ${res.status}`);
  const body = (await res.json()) as { data?: Record<string, unknown> };
  const data = body.data ?? {};
  const raw: Record<string, { t: number; c: number }[]> = {};
  for (const coin of coins) {
    raw[coin.id] = hourly ? hourPoints(data[`${coin.id}H`], coin.tokenIs0) : dayPoints(data[`${coin.id}D`]);
  }
  const out: Record<string, TapeBar[]> = {};
  for (const coin of coins) {
    const series = hourly && coin.wplsQuoted ? quoteInUsd(raw[coin.id], raw.pls ?? []) : raw[coin.id];
    out[coin.id] = closesToBars(series);
  }
  if (hourly) {
    const missing = coins.filter((c) => out[c.id].length < 2);
    if (missing.length > 0) {
      await preferGeckoOhlc(missing, "hour", limit, out);
    }
    const still = coins.filter((c) => out[c.id].length < 2);
    if (still.length) {
      const days = still
        .map(
          (c) =>
            `${c.id}D: tokenDayDatas(first: ${frame === "hour" ? 2 : 7}, orderBy: date, orderDirection: desc, where: {token: "${c.token.toLowerCase()}"}) { date priceUSD }`,
        )
        .join("\n");
      const dayRes = await fetch(GRAPH, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: `query { ${days} }` }),
      });
      if (dayRes.ok) {
        const dayBody = (await dayRes.json()) as { data?: Record<string, unknown> };
        for (const coin of still) {
          const series = dayPoints(dayBody.data?.[`${coin.id}D`]);
          if (series.length >= 2) out[coin.id] = closesToBars(series);
        }
      }
    }
  } else if (limit >= 90 || frame === "atl") {
    // Longer windows + ATL: upgrade close-only bars to real OHLC (candles / ATL mark).
    // Skip 30d gecko hammer — subgraph is enough for the short line chart.
    await preferGeckoOhlc(coins, "day", Math.min(limit, 1000), out);
  }
  if ((out.pls?.length ?? 0) >= 2) storeCharts(frame, out);
  return out;
}

/** One chart read for the whole board. Repeat views reuse the last result. */
export async function loadTapeCharts(
  coins: readonly ChartCoin[],
  frame: TapeFrame,
): Promise<Record<string, TapeBar[]>> {
  const cached = peekTapeCharts(frame);
  if (cached) return cached;
  const pending = chartFlight.get(chartKey(frame));
  if (pending) return pending;
  const job = fetchTapeCharts(coins, frame).finally(() => chartFlight.delete(chartKey(frame)));
  chartFlight.set(chartKey(frame), job);
  return job;
}
