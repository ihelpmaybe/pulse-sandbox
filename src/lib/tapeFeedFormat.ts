/**
 * Pure types, numeric parsing, price formatting, and OHLC bar helpers for tape quotes.
 */
import type { TapeSide } from "../modules/tapePairs";

export type TapeBar = { t: number; o: number; h: number; l: number; c: number; ohlc?: true };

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

export type DexPair = {
  priceUsd?: string;
  priceNative?: string;
  priceChange?: { h24?: number };
  volume?: { h24?: number };
  liquidity?: { usd?: number };
};

export type ChartCoin = {
  side: TapeSide;
  id: string;
  token: string;
  pair: string;
  chartPair?: string;
  tokenIs0: boolean;
  wplsQuoted?: boolean;
};

export function num(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const trimmed = v.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return null;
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
  if (!Number.isFinite(n)) return "—";
  if (n > 0 && n < 0.0001) return `$ ${n.toPrecision(4)}`;
  if (n >= 1000) return `$ ${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  if (n >= 1) return `$ ${n.toFixed(2)}`;
  if (n >= 0.01) return `$ ${n.toFixed(4)}`;
  if (n >= 0.0001) return `$ ${n.toFixed(6).replace(/0+$/, "").replace(/\.$/, "")}`;
  const s = n.toFixed(7).replace(/0+$/, "").replace(/\.$/, "");
  return `$ ${s}`;
}

/** Change across the loaded chart window (first open → last close). */
export function rangeChangePct(bars: TapeBar[]): number | null {
  if (bars.length < 2 || !(bars[bars.length - 1].t > bars[0].t)) return null;
  const open = bars[0].o;
  const close = bars[bars.length - 1].c;
  if (!(open > 0) || !Number.isFinite(open) || !(close > 0) || !Number.isFinite(close)) return null;
  let hi = -Infinity;
  let lo = Infinity;
  for (const b of bars) {
    if (!Number.isFinite(b.h) || !Number.isFinite(b.l)) return null;
    if (b.h > hi) hi = b.h;
    if (b.l < lo) lo = b.l;
  }
  const span = hi - lo;
  /* Flat / stub OHLC (e.g. PRVX atl stuck at 0.0) — hide until real range */
  if (!Number.isFinite(span) || span / open < 0.0005) return null;
  return ((close - open) / open) * 100;
}

export function seriesLow(bars: TapeBar[]): { price: number; t: number } | null {
  let best: TapeBar | null = null;
  for (const b of bars) {
    if (!Number.isFinite(b.l) || b.l <= 0) continue;
    if (best === null || b.l < best.l) best = b;
  }
  return best ? { price: best.l, t: best.t } : null;
}

export function formatTapeQuote(n: number, unit: TapeQuoteUnit): string {
  if (!Number.isFinite(n)) return "—";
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

/** Pick the OHLC side whose last close matches the USD price we show. */
export function barsMatch(bars: TapeBar[], price: number | null): boolean {
  const last = bars[bars.length - 1]?.c;
  if (bars.length < 2 || last == null) return false;
  if (price == null || price <= 0) return true;
  const ratio = last / price;
  return ratio > 0.4 && ratio < 2.5;
}

export function closesToBars(rows: { t: number; c: number }[]): TapeBar[] {
  const sorted = rows
    .filter((r) => Number.isFinite(r.t) && r.t > 0 && Number.isFinite(r.c) && r.c > 0)
    .sort((a, b) => a.t - b.t);
  const asc: { t: number; c: number }[] = [];
  for (const row of sorted) {
    if (asc.length > 0 && asc[asc.length - 1].t === row.t) {
      asc[asc.length - 1] = row;
    } else {
      asc.push(row);
    }
  }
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

export function quoteInUsd(
  points: { t: number; c: number }[],
  pls: { t: number; c: number }[],
): { t: number; c: number }[] {
  if (points.length === 0 || pls.length < 2) return [];
  const scale = [...pls].sort((a, b) => a.t - b.t);
  let i = 0;
  return [...points]
    .sort((a, b) => a.t - b.t)
    .flatMap((p) => {
      while (i + 1 < scale.length && scale[i + 1].t <= p.t) i += 1;
      if (scale[i].t > p.t || p.t - scale[i].t > 3600) return [];
      return [{ t: p.t, c: p.c * scale[i].c }];
    });
}

export function trimToFrame(out: Record<string, TapeBar[]>, frame: TapeFrame): void {
  if (frame === "atl") return;
  const { hourly, limit } = chartSpec(frame);
  const step = hourly ? 3600 : 86400;
  const cutoff = (Math.floor(Date.now() / (1000 * step)) - limit + 1) * step;
  for (const id of Object.keys(out)) out[id] = out[id].filter((bar) => bar.t >= cutoff);
}
