/**
 * Tape quotes: DexScreener pair (price, 24h) + GeckoTerminal OHLC (line/candle)
 * + PulseX subgraph chart series. Public read APIs. No key.
 */
import type { TapeSide } from "../modules/tapePairs";
import { politeFetch, retryAfterMs } from "./polite";
import {
  barsMatch,
  chartSpec,
  closesToBars,
  num,
  priceForSide,
  quoteInUsd,
  trimToFrame,
  type ChartCoin,
  type TapeBar,
  type TapeFrame,
  type TapeQuote,
} from "./tapeFeedFormat";
import {
  getActiveSpotFlight,
  getCachedDex,
  loadDex,
  peekTapeSpots,
} from "./tapeFeedSpots";

export {
  chartSpec,
  formatTapePrice,
  formatTapeQuote,
  priceForSide,
  rangeChangePct,
  seriesLow,
  type TapeBar,
  type TapeFrame,
  type TapeQuote,
  type TapeQuoteUnit,
} from "./tapeFeedFormat";
export {
  loadTapeSpot,
  loadTapeSpots,
  peekTapeSpots,
} from "./tapeFeedSpots";

const GRAPH = "https://graph.pulsechain.com/subgraphs/name/pulsechain/pulsex";
const CHART_MS = 600_000;
const GECKO_MIN_COOLDOWN_MS = 60_000;
const GECKO_MAX_COOLDOWN_MS = 600_000;

const barCache = new Map<string, { at: number; bars: TapeBar[] }>();
const barFlight = new Map<string, Promise<TapeBar[]>>();
let geckoQueue = Promise.resolve();
let geckoNextRead = 0;
let geckoCooldown = 0;

const chartMem = new Map<string, { at: number; data: Record<string, TapeBar[]> }>();
const chartFlight = new Map<string, Promise<Record<string, TapeBar[]>>>();

function parseOhlcv(body: unknown): TapeBar[] {
  const list = (
    body as { data?: { attributes?: { ohlcv_list?: number[][] } } }
  )?.data?.attributes?.ohlcv_list;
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
    if (l <= 0 || l > Math.min(o, c) || h < Math.max(o, c)) continue;
    bars.push({ t, o, h, l, c, ohlc: true });
  }
  bars.sort((a, b) => a.t - b.t);
  return bars;
}

function dayPoints(rows: unknown): { t: number; c: number }[] {
  if (!Array.isArray(rows)) return [];
  const points: { t: number; c: number }[] = [];
  for (const row of rows as { date?: unknown; priceUSD?: unknown }[]) {
    const t = num(row?.date);
    const c = num(row?.priceUSD);
    if (t != null && t > 0 && c != null && c > 0) points.push({ t, c });
  }
  return points;
}

function hourPoints(rows: unknown, tokenIs0: boolean): { t: number; c: number }[] {
  if (!Array.isArray(rows)) return [];
  const points: { t: number; c: number }[] = [];
  for (const row of rows as { hourStartUnix?: unknown; reserve0?: unknown; reserve1?: unknown }[]) {
    const t = num(row?.hourStartUnix);
    const r0 = num(row?.reserve0);
    const r1 = num(row?.reserve1);
    if (t == null || t <= 0 || r0 == null || r1 == null || !(r0 > 0) || !(r1 > 0)) continue;
    points.push({ t, c: tokenIs0 ? r1 / r0 : r0 / r1 });
  }
  return points;
}

const chartKey = (frame: TapeFrame, candles: boolean) => `v7:${frame}:${candles ? "ohlc" : "line"}`;

export function peekTapeCharts(frame: TapeFrame, candles = false): Record<string, TapeBar[]> | null {
  const key = chartKey(frame, candles);
  const hit = chartMem.get(key);
  if (hit && Date.now() - hit.at < CHART_MS) return hit.data;
  try {
    if (typeof sessionStorage === "undefined") return null;
    const raw = sessionStorage.getItem(`tape-charts:${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at: number; data: Record<string, TapeBar[]> };
    if (
      !parsed?.data ||
      typeof parsed.data !== "object" ||
      Array.isArray(parsed.data) ||
      !Number.isFinite(parsed.at) ||
      parsed.at > Date.now() ||
      Date.now() - parsed.at >= CHART_MS
    ) {
      return null;
    }
    if (
      !Object.values(parsed.data).every(
        (bars) =>
          Array.isArray(bars) &&
          bars.every((bar) => bar && [bar.t, bar.o, bar.h, bar.l, bar.c].every(Number.isFinite)),
      )
    ) {
      return null;
    }
    chartMem.set(key, parsed);
    return parsed.data;
  } catch {
    return null;
  }
}

function storeCharts(frame: TapeFrame, candles: boolean, data: Record<string, TapeBar[]>) {
  const key = chartKey(frame, candles);
  const row = { at: Date.now(), data };
  chartMem.set(key, row);
  try {
    if (typeof sessionStorage === "undefined") return;
    sessionStorage.setItem(`tape-charts:${key}`, JSON.stringify(row));
  } catch {
    /* ignore quota */
  }
}

async function geckoOhlcv(
  pair: string,
  path: "hour" | "day",
  limit: number,
  token: string = "base",
): Promise<TapeBar[]> {
  const url =
    `/tape-gecko/api/v2/networks/pulsechain/pools/${pair}` +
    `/ohlcv/${path}?aggregate=1&limit=${limit}&currency=usd&token=${token}`;
  const cached = barCache.get(url);
  const ttl = path === "hour" ? 600_000 : 3_600_000;
  if (cached && Date.now() - cached.at < ttl) return cached.bars;
  const pending = barFlight.get(url);
  if (pending) return pending;
  const job = geckoQueue
    .then(async () => {
      if (Date.now() < geckoCooldown) return cached?.bars ?? [];
      const wait = geckoNextRead - Date.now();
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      try {
        const res = await politeFetch(url, {
          headers: { accept: "application/json" },
          max429Retries: 0,
        });
        if (res.status === 429) {
          const rawDelay = retryAfterMs(res, 0);
          const bounded = Math.min(
            GECKO_MAX_COOLDOWN_MS,
            Math.max(GECKO_MIN_COOLDOWN_MS, Number.isFinite(rawDelay) ? rawDelay : 0),
          );
          geckoCooldown = Date.now() + bounded;
        }
        if (!res.ok) return cached?.bars ?? [];
        const bars = parseOhlcv(await res.json());
        if (bars.length >= 2) barCache.set(url, { at: Date.now(), bars });
        return bars;
      } catch {
        return cached?.bars ?? [];
      } finally {
        geckoNextRead = Date.now() + 280;
      }
    })
    .finally(() => barFlight.delete(url));
  geckoQueue = job.then(
    () => {},
    () => {},
  );
  barFlight.set(url, job);
  return job;
}

async function matchedOhlcv(
  pair: string,
  path: "hour" | "day",
  limit: number,
  side: TapeSide,
  spot: number | null,
) {
  const bars = await geckoOhlcv(pair, path, limit, side);
  if (barsMatch(bars, spot)) return bars;
  if (!(spot != null && spot > 0) || Date.now() < geckoCooldown) return [];
  const other = await geckoOhlcv(pair, path, limit, side === "base" ? "quote" : "base");
  return barsMatch(other, spot) ? other : [];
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
  const spotFlight = getActiveSpotFlight();
  const spots = spotFlight ? await spotFlight.catch(() => null) : peekTapeSpots();
  let misses = 0;
  for (const coin of ordered) {
    const dex = getCachedDex(coin.pair);
    const spot = dex ? priceForSide(dex, coin.side) : spots?.[coin.id]?.priceUsd ?? null;
    const bars = await geckoOhlcv(coin.pair, path, limit, coin.token);
    if (barsMatch(bars, spot)) {
      out[coin.id] = bars;
      misses = 0;
    } else {
      misses += 1;
      if (misses >= 2) break;
    }
  }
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
    const { hourly, limit } = chartSpec(frame);
    quote.bars = await matchedOhlcv(pair, hourly ? "hour" : "day", limit, side, priceUsd);
  } catch (err) {
    quote.error = err instanceof Error ? err.message : "chart failed";
  }
  return quote;
}

export async function loadFeaturedBars(coin: ChartCoin, frame: TapeFrame) {
  const { hourly, limit } = chartSpec(frame);
  const bars = await geckoOhlcv(coin.pair, hourly ? "hour" : "day", limit, coin.token);
  const data = { [coin.id]: bars };
  trimToFrame(data, frame);
  return data[coin.id];
}

async function fetchTapeCharts(
  coins: readonly ChartCoin[],
  frame: TapeFrame,
  candles = false,
): Promise<Record<string, TapeBar[]>> {
  const { hourly, limit } = chartSpec(frame);
  if (candles) {
    const out: Record<string, TapeBar[]> = {};
    await preferGeckoOhlc(coins, hourly ? "hour" : "day", limit, out);
    trimToFrame(out, frame);
    if (Object.values(out).some((bars) => bars.length >= 2)) storeCharts(frame, true, out);
    return out;
  }
  const fields = hourly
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
  const res = await politeFetch(GRAPH, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: `query { ${fields} }` }),
  }).catch(() => null);
  if (!res?.ok && !hourly) throw new Error(`chart ${res?.status ?? "unavailable"}`);
  const body = res?.ok
    ? ((await res.json().catch(() => ({}))) as { data?: Record<string, unknown> })
    : {};
  const data = body.data ?? {};
  const raw: Record<string, { t: number; c: number }[]> = {};
  for (const coin of coins) {
    raw[coin.id] = hourly
      ? hourPoints(data[`${coin.id}H`], coin.tokenIs0)
      : dayPoints(data[`${coin.id}D`]);
  }
  const out: Record<string, TapeBar[]> = {};
  for (const coin of coins) {
    const series =
      hourly && coin.wplsQuoted ? quoteInUsd(raw[coin.id], raw.pls ?? []) : raw[coin.id];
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
      const dayRes = await politeFetch(GRAPH, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: `query { ${days} }` }),
      }).catch(() => null);
      if (dayRes?.ok) {
        const dayBody = (await dayRes.json().catch(() => ({}))) as {
          data?: Record<string, unknown>;
        };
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
  trimToFrame(out, frame);
  if ((out.pls?.length ?? 0) >= 2) storeCharts(frame, false, out);
  return out;
}

/** One chart read for the whole board. Repeat views reuse the last result. */
export async function loadTapeCharts(
  coins: readonly ChartCoin[],
  frame: TapeFrame,
  candles = false,
): Promise<Record<string, TapeBar[]>> {
  const cached = peekTapeCharts(frame, candles);
  if (cached) return cached;
  const key = chartKey(frame, candles);
  const pending = chartFlight.get(key);
  if (pending) return pending;
  const job = fetchTapeCharts(coins, frame, candles).finally(() => chartFlight.delete(key));
  chartFlight.set(key, job);
  return job;
}
