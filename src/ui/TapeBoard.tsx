import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  formatTapeQuote,
  loadFeaturedBars,
  loadTapeCharts,
  loadTapeSpots,
  peekTapeCharts,
  peekTapeSpots,
  rangeChangePct,
  seriesLow,
  type TapeBar,
  type TapeFrame,
  type TapeQuoteUnit,
} from "../lib/tapeFeed";
import {
  TAPE_PAIRS,
  dexScreenerPairUrl,
  type TapePair,
} from "../modules/tapePairs";
import { TapeChart, type TapeDraw } from "./TapeChart";

const EMPTY_BARS: TapeBar[] = [];
const CandleCanvas = lazy(async () => ({ default: (await import("./HexChartCanvas")).HexChartCanvas }));

const COIN_COLOR: Record<string, string> = {
  pls: "#8b7cff",
  hex: "#c084fc",
  plsx: "#34d399",
  inc: "#4ade80",
  weth: "#93c5fd",
  prvx: "#f5c16c",
  usdc: "#7dd3fc",
  dai: "#fbbf24",
  usdt: "#2dd4bf",
};

const BUY_HREF: Record<string, string> = {
  pls: "https://provex.com",
  hex: "https://app.0xcoast.com",
  plsx: "https://app.0xcoast.com",
  inc: "https://app.0xcoast.com",
  prvx: "https://provex.com",
};

export type TapeSort = "board" | "gainers" | "losers" | "volume";

type Cell = {
  priceUsd: number | null;
  change24: number | null;
  volume24: number | null;
  liquidityUsd: number | null;
  bars: TapeBar[];
  error?: string;
};

function money(n: number | null): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", notation: n >= 1000 ? "compact" : "standard",
    maximumFractionDigits: n < 1 ? 2 : 1,
  }).format(n);
}

function tokenAmt(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n >= 1e12) return `${(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  return n.toLocaleString();
}

function formatUtcDate(sec: number): string {
  if (!Number.isFinite(sec)) return "UTC";
  const d = new Date(sec * 1000);
  return Number.isNaN(d.getTime()) ? "UTC" : `${d.toISOString().slice(0, 10)} UTC`;
}

function compareNullable(a: number | null, b: number | null, dir: "asc" | "desc"): number {
  const aOk = a != null && Number.isFinite(a);
  const bOk = b != null && Number.isFinite(b);
  if (!aOk && !bOk) return 0;
  if (!aOk) return 1;
  if (!bOk) return -1;
  return dir === "desc" ? b - a : a - b;
}

function scaleBars(bars: TapeBar[], pls: TapeBar[], unit: TapeQuoteUnit, isPls: boolean): TapeBar[] {
  if (unit === "usd") return bars;
  if (isPls) {
    return bars
      .filter((bar) => Number.isFinite(bar.t))
      .map(({ t }) => ({ t, o: 1, h: 1, l: 1, c: 1 }));
  }
  const reference = new Map(pls.map((bar) => [bar.t, bar]));
  return bars.flatMap((bar) => {
    const px = reference.get(bar.t);
    if (
      !px ||
      !Number.isFinite(bar.t) ||
      !Number.isFinite(bar.o) ||
      !Number.isFinite(bar.c) ||
      !Number.isFinite(px.o) ||
      !Number.isFinite(px.c) ||
      !(px.o > 0 && px.c > 0 && bar.o > 0 && bar.c > 0)
    ) {
      return [];
    }
    const o = bar.o / px.o;
    const c = bar.c / px.c;
    return [{ t: bar.t, o, h: Math.max(o, c), l: Math.min(o, c), c }];
  });
}

export function TapeBoard({
  draw,
  frame,
  openId,
  onOpen,
  expand = true,
  quote = "usd",
  deadPlsx = null,
  filter = "",
  sort = "board",
}: {
  draw: TapeDraw;
  frame: TapeFrame;
  openId: string | null;
  onOpen: (id: string) => void;
  /** Desk tile opens a bigger chart. The homepage does not. */
  expand?: boolean;
  quote?: TapeQuoteUnit;
  deadPlsx?: number | null;
  filter?: string;
  sort?: TapeSort;
}) {
  const [spots, setSpots] = useState(() => peekTapeSpots() ?? {});
  const [watch, setWatch] = useState<string[]>(() => {
    try {
      const ids: unknown = JSON.parse(localStorage.getItem("tape-watch") ?? "[]");
      return TAPE_PAIRS.filter((coin) => Array.isArray(ids) && ids.includes(coin.id)).map((coin) => coin.id);
    } catch { return []; }
  });
  const [watchOnly, setWatchOnly] = useState(false);
  const candles = draw === "candle" && quote === "usd";
  const [loaded, setLoaded] = useState(() => ({ frame, candles, data: peekTapeCharts(frame, candles) }));
  const [chartError, setChartError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void loadTapeSpots(TAPE_PAIRS).then((fresh) => {
      if (active) setSpots((previous) => ({ ...previous, ...fresh }));
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    let boardReady = false;
    setChartError(null);
    const prefetch = async () => {
      if (!active || boardReady || peekTapeCharts(frame, candles)?.pls?.length) return;
      const pls = TAPE_PAIRS.find((coin) => coin.id === "pls");
      if (!pls) return;
      try {
        const bars = await loadFeaturedBars(pls, frame);
        if (active && !boardReady && bars.length >= 2) {
          setLoaded((prev) => ({
            frame, candles,
            data: { ...(prev.frame === frame && prev.candles === candles ? prev.data : {}), pls: bars },
          }));
        }
      } catch {
        /* main refresh handles retry */
      }
    };
    const idle = window.requestIdleCallback?.(() => void prefetch(), { timeout: 1200 });
    const refresh = async () => {
      let delay = 600_000;
      try {
        const data = await loadTapeCharts(TAPE_PAIRS, frame, candles);
        if (!active) return;
        if (Object.values(data).some((bars) => bars.length >= 2)) {
          boardReady = !!data.pls?.length;
          setChartError(null);
          setLoaded({ frame, candles, data });
        } else {
          setChartError("Chart series unavailable — retrying automatically.");
          delay = 60_000;
        }
      } catch {
        if (active) setChartError("Chart feed unavailable — retrying automatically.");
        delay = 60_000;
      }
      if (active) timer = window.setTimeout(() => void refresh(), delay);
    };
    void refresh();
    return () => {
      active = false;
      if (timer != null) window.clearTimeout(timer);
      if (idle != null) window.cancelIdleCallback?.(idle);
    };
  }, [frame, candles]);

  const charts = loaded.frame === frame && loaded.candles === candles ? loaded.data : peekTapeCharts(frame, candles);
  const cells = useMemo(() => {
    const result: Record<string, Cell> = {};
    for (const coin of TAPE_PAIRS) {
      const spot = spots[coin.id];
      const bars = charts?.[coin.id] ?? [];
      if (!spot && !bars.length) continue;
      result[coin.id] = {
        priceUsd: spot?.priceUsd ?? null,
        change24: spot?.change24 ?? null,
        volume24: spot?.volume24 ?? null,
        liquidityUsd: spot?.liquidityUsd ?? null,
        bars,
      };
    }
    return result;
  }, [charts, spots]);

  const open = TAPE_PAIRS.find((c) => c.id === openId) ?? null;
  const openCell = open ? cells[open.id] : undefined;
  const plsBars = cells.pls?.bars ?? EMPTY_BARS;
  const plsUsd = cells.pls?.priceUsd ?? null;
  const q = filter.trim().toLowerCase();

  const scaledByCoin = useMemo(() => {
    const out: Record<string, TapeBar[]> = {};
    for (const coin of TAPE_PAIRS) {
      out[coin.id] = scaleBars(cells[coin.id]?.bars ?? EMPTY_BARS, plsBars, quote, coin.id === "pls");
    }
    return out;
  }, [cells, plsBars, quote]);

  const hasAnyBars = useMemo(
    () => Object.values(cells).some((cell) => cell.bars.length >= 2),
    [cells],
  );

  const ordered = useMemo(() => {
    let list = [...TAPE_PAIRS];
    if (watchOnly) list = list.filter((coin) => watch.includes(coin.id));
    if (q) {
      list = list.filter(
        (c) =>
          c.symbol.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.role.toLowerCase().includes(q),
      );
    }
    if (sort === "board") return list;
    const scored = list.map((coin) => {
      const cell = cells[coin.id];
      const bars = scaledByCoin[coin.id] ?? EMPTY_BARS;
      const range = rangeChangePct(bars);
      return {
        coin,
        range,
        vol: cell?.volume24 ?? null,
      };
    });
    if (sort === "volume") scored.sort((a, b) => compareNullable(a.vol, b.vol, "desc"));
    else if (sort === "gainers") scored.sort((a, b) => compareNullable(a.range, b.range, "desc"));
    else scored.sort((a, b) => compareNullable(a.range, b.range, "asc"));
    return scored.map(({ coin }) => coin);
  }, [cells, q, scaledByCoin, sort, watch, watchOnly]);

  return (
    <div className="tape-board nodrag nowheel">
      {ordered.length === 0 && <p role="status">{q ? `No coins match “${filter.trim()}”.` : "Select coins in Watchlist to show them here."}</p>}
      {chartError && !hasAnyBars && <p className="tape-fine" role="status">{chartError}</p>}
      <div className="tape-grid">
        {ordered.map((coin) => (
          <TapeTile
            key={coin.id}
            coin={coin}
            cell={cells[coin.id]}
            draw={quote === "pls" ? "line" : draw}
            frame={frame}
            open={coin.id === openId}
            expand={expand}
            quote={quote}
            plsUsd={plsUsd}
            bars={scaledByCoin[coin.id] ?? EMPTY_BARS}
            deadPlsx={coin.id === "plsx" ? deadPlsx : null}
            featured={coin.id === "pls" && !q && sort === "board"}
            onOpen={() => onOpen(coin.id)}
          />
        ))}
      </div>
      {!expand && <details className="tape-watch">
        <summary>Watchlist ({watch.length})</summary>
        <label><input type="checkbox" checked={watchOnly} onChange={(e) => setWatchOnly(e.target.checked)} /> Show watched coins only</label>
        <div>{TAPE_PAIRS.map((coin) => <label key={coin.id}>
          <input type="checkbox" checked={watch.includes(coin.id)} onChange={(e) => {
            const next = e.target.checked ? [...watch, coin.id] : watch.filter((id) => id !== coin.id);
            setWatch(next);
            try { localStorage.setItem("tape-watch", JSON.stringify(next)); } catch { /* session only */ }
          }} /> {coin.symbol}
        </label>)}</div>
      </details>}
      {expand && open && openCell ? (
        <div className="tape-open">
          <div className="tape-open-head">
            <strong>
              {open.symbol} · {open.name}
            </strong>
            <span className={deltaClass(openCell.change24)}>
              {displayPrice(open, openCell, quote, plsUsd)}
              {openCell.change24 != null
                ? `  ${openCell.change24 > 0 ? "+" : ""}${openCell.change24.toFixed(1)}% (24h USD)`
                : ""}
            </span>
            <a
              href={dexScreenerPairUrl(open.pair)}
              target="_blank"
              rel="noreferrer"
            >
              DexScreener
            </a>
          </div>
          <TapeChart
            bars={scaledByCoin[open.id] ?? EMPTY_BARS}
            draw={quote === "pls" ? "line" : draw}
            height={220}
            markAtl={frame === "atl"}
          />
          <div className="tape-fine">
            24h vol {money(openCell.volume24)} · liq {money(openCell.liquidityUsd)}
            {openCell.error ? ` · ${openCell.error}` : ""}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function displayPrice(
  coin: TapePair,
  cell: Cell | undefined,
  quote: TapeQuoteUnit,
  plsUsd: number | null,
): string {
  if (quote === "pls") {
    if (coin.id === "pls") return "1 PLS";
    if (cell?.priceUsd != null && plsUsd != null && plsUsd > 0) {
      return formatTapeQuote(cell.priceUsd / plsUsd, "pls");
    }
    return "—";
  }
  return cell?.priceUsd != null ? formatTapeQuote(cell.priceUsd, "usd") : "—";
}

function deltaClass(n: number | null | undefined): string {
  if (n == null) return "tape-flat";
  if (n > 0) return "tape-up";
  if (n < 0) return "tape-down";
  return "tape-flat";
}

function TapeTile({
  coin,
  cell,
  draw,
  frame,
  open,
  expand,
  quote,
  plsUsd,
  bars,
  deadPlsx,
  featured,
  onOpen,
}: {
  coin: TapePair;
  cell: Cell | undefined;
  draw: TapeDraw;
  frame: TapeFrame;
  open: boolean;
  expand: boolean;
  quote: TapeQuoteUnit;
  plsUsd: number | null;
  bars: TapeBar[];
  deadPlsx: number | null;
  featured: boolean;
  onOpen: () => void;
}) {
  const range = rangeChangePct(bars);
  const ch = range;
  const low = seriesLow(bars);
  const spanSec = bars.length > 0 ? bars[bars.length - 1]!.t - bars[0]!.t : NaN;
  const coverageDays =
    frame === "atl" && Number.isFinite(spanSec) && spanSec >= 0
      ? 1 + Math.floor(spanSec / 86_400)
      : null;
  const deadUsd =
    deadPlsx != null && cell?.priceUsd != null ? deadPlsx * cell.priceUsd : null;
  return (
    <div
      className={`tape-tile${open ? " open" : ""}${featured ? " featured" : ""}${!cell ? " tape-tile-pending" : ""}`}
      onClick={expand ? onOpen : undefined}
      role={expand ? "button" : undefined}
      tabIndex={expand ? 0 : undefined}
      onKeyDown={(e) => {
        if (!expand || e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      <div className="tape-tile-top">
        <div className="tape-id">
          {coin.logo ? <img src={coin.logo} alt="" width={28} height={28} /> : <span className="tape-mark">{coin.symbol.slice(0, 1)}</span>}
          <span>
            <span className="tape-sym">{coin.symbol}</span>
            <span className="tape-name">{coin.role}</span>
          </span>
        </div>
        <div className="tape-quote">
          <div className="tape-px">{cell ? displayPrice(coin, cell, quote, plsUsd) : <span className="tape-price-placeholder" aria-label="Waiting for price" role="img" />}</div>
          <span className={deltaClass(ch ?? null)}>
            {ch == null ? "" : ch !== 0 && Math.abs(ch) < 0.05
              ? `${ch > 0 ? "+" : "−"}<0.1%`
              : `${ch > 0 ? "+" : ""}${ch.toFixed(1)}%`}
            {coverageDays != null ? (
              <span className="tape-range-tag" title={`${bars.length} daily samples in the loaded window`}> ≈{coverageDays.toLocaleString()} days</span>
            ) : range != null ? (
              <span className="tape-range-tag"> range</span>
            ) : null}
          </span>
        </div>
      </div>
      <div className="tape-actions">
        <a
          className="tape-pill"
          aria-label={`Buy ${coin.symbol}`}
          href={BUY_HREF[coin.id] ?? "https://app.pulsex.com"}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
        >
          Buy
        </a>
        <a
          className="tape-pill"
          aria-label={`Trade ${coin.symbol} on DexScreener`}
          href={dexScreenerPairUrl(coin.pair)}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
        >
          Trade
        </a>
        {!expand && <a className="tape-pill" href={`./?tape=${encodeURIComponent(coin.id)}`} aria-label={`Open ${coin.symbol} on the desk`}>Desk</a>}
        {deadPlsx != null ? (
          <span className="tape-burn" title="PLSX at the dead address">
            Dead {tokenAmt(deadPlsx)} PLSX{deadUsd != null ? ` · ≈${money(deadUsd)}` : ""}
          </span>
        ) : frame === "atl" && low != null ? (
          <span className="tape-fine" title={`Loaded series low · ${formatUtcDate(low.t)}`}>
            {bars.every((bar) => bar.ohlc) ? "Low" : "Sampled low"} {formatTapeQuote(low.price, quote)}
          </span>
        ) : null}
        {featured || (deadPlsx == null && !(frame === "atl" && low)) ? (
          <span className="tape-fine">
            {[
              cell?.volume24 != null && `24h vol ${money(cell.volume24)}`,
              cell?.liquidityUsd != null && `Liq ${money(cell.liquidityUsd)}`,
            ].filter(Boolean).join(" · ")}
          </span>
        ) : null}
      </div>
      {featured && !expand && draw === "candle" && quote === "usd" && bars.length >= 2 &&
        new URLSearchParams(location.search).get("chart") === "tv" ? (
        <Suspense fallback={<div className="tape-chart" style={{ height: 220, background: "#000" }} />}>
          <CandleCanvas bars={bars} label={`${coin.symbol} USD candlestick chart`} height={220} />
        </Suspense>
      ) : (
        <TapeChart bars={bars} height={featured ? 380 : 72} draw={quote === "pls" ? "line" : draw} color={COIN_COLOR[coin.id]} markAtl={frame === "atl"} inspectQuote={featured ? quote : undefined} />
      )}
    </div>
  );
}
