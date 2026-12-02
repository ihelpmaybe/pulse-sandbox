/**
 * HEX chart feed — same CoinTrader / CoinMarketCap UDF that powers hexchart.com.
 * Live: desk proxy `/hexchart-api` → charts.cointrader.pro
 * Fallback: shipped daily snapshots under /hexchart/HEX-{pair}-1D.json
 */

export type HexChartPair = "USD" | "BTC" | "ETH";
export type HexChartResolution = "60" | "240" | "1D" | "1W" | "1M";

export type HexChartBar = {
  /** unix seconds */
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v?: number;
};

export type HexChartTicker = {
  symbol: string;
  pair: HexChartPair;
  price: number | null;
  description: string;
  datasource: string;
  currency: string;
};

export type HexChartHistory = {
  pair: HexChartPair;
  resolution: HexChartResolution;
  bars: HexChartBar[];
  source: "live" | "snapshot";
  datasource: string;
};

export const HEX_CHART_PAIRS: readonly HexChartPair[] = ["USD", "BTC", "ETH"];

export const HEX_CHART_RESOLUTIONS: readonly {
  id: HexChartResolution;
  label: string;
}[] = [
  { id: "60", label: "1H" },
  { id: "240", label: "4H" },
  { id: "1D", label: "D" },
  { id: "1W", label: "W" },
  { id: "1M", label: "M" },
];

/** HEX launch-ish floor for history requests (Dec 2019). */
const FROM_FLOOR = 1_575_158_400;

const histCache = new Map<string, HexChartHistory>();
const histFlight = new Map<string, Promise<HexChartHistory>>();
const tickCache = new Map<string, { at: number; tick: HexChartTicker }>();

type UdfHistory = {
  s?: string;
  t?: number[];
  o?: number[];
  h?: number[];
  l?: number[];
  c?: number[];
  v?: number[];
  errmsg?: string;
};

type SnapshotFile = {
  symbol?: string;
  pair?: string;
  resolution?: string;
  datasource?: string;
  price?: number | null;
  bars?: HexChartBar[];
};

function cacheKey(pair: HexChartPair, resolution: HexChartResolution): string {
  return `${pair}|${resolution}`;
}

function parseUdf(body: UdfHistory): HexChartBar[] {
  if (body.s !== "ok" || !Array.isArray(body.t)) return [];
  const { t, o, h, l, c, v } = body;
  if (![o, h, l, c].every((arr) => Array.isArray(arr) && arr!.length === t.length)) {
    return [];
  }
  const bars: HexChartBar[] = [];
  for (let i = 0; i < t.length; i++) {
    const ti = t[i];
    const oi = o![i];
    const hi = h![i];
    const li = l![i];
    const ci = c![i];
    if (![ti, oi, hi, li, ci].every((n) => typeof n === "number" && Number.isFinite(n))) {
      continue;
    }
    bars.push({
      t: ti,
      o: oi,
      h: hi,
      l: li,
      c: ci,
      v: typeof v?.[i] === "number" ? v[i] : undefined,
    });
  }
  return bars;
}

async function loadSnapshot(pair: HexChartPair): Promise<HexChartHistory | null> {
  try {
    const res = await fetch(`./hexchart/HEX-${pair}-1D.json`, {
      headers: { accept: "application/json" },
    });
    if (!res.ok) return null;
    const body = (await res.json()) as SnapshotFile;
    if (!Array.isArray(body.bars) || body.bars.length < 2) return null;
    return {
      pair,
      resolution: "1D",
      bars: body.bars,
      source: "snapshot",
      datasource: body.datasource ?? "CoinMarketCap",
    };
  } catch {
    return null;
  }
}

async function fetchLiveHistory(
  pair: HexChartPair,
  resolution: HexChartResolution,
): Promise<HexChartHistory> {
  const to = Math.floor(Date.now() / 1000);
  const qs = new URLSearchParams({
    symbol: `HEX:${pair}`,
    resolution,
    from: String(FROM_FLOOR),
    to: String(to),
  });
  const res = await fetch(`/hexchart-api/api/history?${qs}`, {
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw new Error(`hexchart history ${res.status}`);
  const body = (await res.json()) as UdfHistory;
  if (body.s === "error") throw new Error(body.errmsg || "hexchart history error");
  const bars = parseUdf(body);
  if (bars.length < 2) throw new Error("hexchart history empty");
  return {
    pair,
    resolution,
    bars,
    source: "live",
    datasource: "CoinMarketCap",
  };
}

/** Full OHLC for pair × resolution. Live first; 1D falls back to shipped snapshot. */
export async function fetchHexChartHistory(
  pair: HexChartPair,
  resolution: HexChartResolution = "1D",
): Promise<HexChartHistory> {
  const key = cacheKey(pair, resolution);
  const hit = histCache.get(key);
  if (hit) return hit;
  const pending = histFlight.get(key);
  if (pending) return pending;

  const job = (async () => {
    try {
      const live = await fetchLiveHistory(pair, resolution);
      histCache.set(key, live);
      return live;
    } catch (err) {
      if (resolution === "1D") {
        const snap = await loadSnapshot(pair);
        if (snap) {
          histCache.set(key, snap);
          return snap;
        }
      }
      const detail =
        err instanceof Error ? err.message : "hexchart history failed";
      if (resolution !== "1D") {
        throw new Error(
          `${detail} · no shipped snapshot for ${resolution} (only 1D falls back)`,
          { cause: err },
        );
      }
      throw err instanceof Error ? err : new Error(detail);
    }
  })().finally(() => histFlight.delete(key));

  histFlight.set(key, job);
  return job;
}

export async function fetchHexChartTicker(
  pair: HexChartPair,
): Promise<HexChartTicker> {
  const cached = tickCache.get(pair);
  if (cached && Date.now() - cached.at < 60_000) return cached.tick;

  try {
    const res = await fetch(
      `/hexchart-api/api/ticker_summary?ticker=${encodeURIComponent(`HEX:${pair}`)}`,
      { headers: { accept: "application/json" } },
    );
    if (!res.ok) throw new Error(`ticker ${res.status}`);
    const body = (await res.json()) as {
      price?: number;
      description?: string;
      datasource?: string;
      currency?: string;
      symbol?: string;
    };
    const tick: HexChartTicker = {
      symbol: body.symbol ?? `HEX:${pair}`,
      pair,
      price: typeof body.price === "number" ? body.price : null,
      description: body.description ?? `HEX/${pair}`,
      datasource: body.datasource ?? "CoinMarketCap",
      currency: body.currency ?? pair,
    };
    tickCache.set(pair, { at: Date.now(), tick });
    return tick;
  } catch {
    const snap = await loadSnapshot(pair);
    const last = snap?.bars[snap.bars.length - 1]?.c ?? null;
    return {
      symbol: `HEX:${pair}`,
      pair,
      price: last,
      description: `HEX/${pair}`,
      datasource: snap?.datasource ?? "snapshot",
      currency: pair,
    };
  }
}

export function formatHexChartPrice(n: number, pair: HexChartPair): string {
  if (pair === "USD") {
    if (n >= 1) return `$${n.toFixed(4)}`;
    if (n >= 0.01) return `$${n.toFixed(6)}`;
    return `$${n.toPrecision(4)}`;
  }
  if (pair === "BTC") return `${n.toPrecision(4)} BTC`;
  return `${n.toPrecision(4)} ETH`;
}

export function hexChartPageUrl(pair: HexChartPair): string {
  if (pair === "USD") return "https://hexchart.com/";
  return `https://hexchart.com/${pair.toLowerCase()}`;
}

export function clearHexChartCache(): void {
  histCache.clear();
  tickCache.clear();
}
