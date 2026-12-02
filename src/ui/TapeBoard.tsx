import { useEffect, useMemo, useState } from "react";
import {
  formatTapeQuote,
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
  if (n == null) return "—";
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}k`;
  return `$${n.toFixed(0)}`;
}

function tokenAmt(n: number): string {
  if (n >= 1e12) return `${(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  return n.toLocaleString();
}

function scaleBars(bars: TapeBar[], pls: TapeBar[], unit: TapeQuoteUnit, isPls: boolean): TapeBar[] {
  if (unit === "usd") return bars;
  if (isPls) return bars.map(({ t }) => ({ t, o: 1, h: 1, l: 1, c: 1 }));
  const reference = new Map(pls.map((bar) => [bar.t, bar]));
  return bars.flatMap((bar) => {
    const px = reference.get(bar.t);
    if (!px || !(px.o > 0 && px.c > 0)) return [];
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
  const candles = draw === "candle" && quote === "usd";
  const [loaded, setLoaded] = useState(() => ({ frame, candles, data: peekTapeCharts(frame, candles) }));
  useEffect(() => {
    let active = true;
    void loadTapeSpots(TAPE_PAIRS).then((fresh) => {
      if (active) setSpots((previous) => ({ ...previous, ...fresh }));
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    let timer: number;
    const refresh = async () => {
      let delay = 600_000;
      try {
        const data = await loadTapeCharts(TAPE_PAIRS, frame, candles);
        if (!active) return;
        if (Object.values(data).some((bars) => bars.length >= 2)) {
          setLoaded({ frame, candles, data });
        } else {
          delay = 60_000;
        }
      } catch {
        delay = 60_000;
      }
      if (active) timer = window.setTimeout(() => void refresh(), delay);
    };
    void refresh();
    return () => {
      active = false;
      window.clearTimeout(timer);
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

  const ordered = useMemo(() => {
    let list = [...TAPE_PAIRS];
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
      const bars = scaleBars(cell?.bars ?? [], plsBars, quote, coin.id === "pls");
      const range = rangeChangePct(bars);
      return {
        coin,
        range,
        vol: cell?.volume24 ?? -Infinity,
      };
    });
    if (sort === "volume") scored.sort((a, b) => b.vol - a.vol);
    else if (sort === "gainers") scored.sort((a, b) => (b.range ?? -Infinity) - (a.range ?? -Infinity));
    else scored.sort((a, b) => (a.range ?? Infinity) - (b.range ?? Infinity));
    return scored.map(({ coin }) => coin);
  }, [cells, plsBars, q, quote, sort]);

  return (
    <div className="tape-board nodrag nowheel">
      {ordered.length === 0 && <p role="status">No coins match “{filter.trim()}”.</p>}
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
            bars={scaleBars(cells[coin.id]?.bars ?? [], plsBars, quote, coin.id === "pls")}
            deadPlsx={coin.id === "plsx" ? deadPlsx : null}
            featured={coin.id === "pls" && !q && sort === "board"}
            onOpen={() => onOpen(coin.id)}
          />
        ))}
      </div>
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
            bars={scaleBars(openCell.bars, plsBars, quote, open.id === "pls")}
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
  const coverageDays = frame === "atl" && bars.length > 0
    ? 1 + Math.floor((bars[bars.length - 1].t - bars[0].t) / 86_400)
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
          <div className="tape-px">{displayPrice(coin, cell, quote, plsUsd)}</div>
          <span className={deltaClass(ch ?? null)}>
            {ch == null ? "" : `${ch > 0 ? "+" : ""}${ch.toFixed(1)}%`}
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
        {deadPlsx != null ? (
          <span className="tape-burn" title="PLSX at the dead address">
            Dead {tokenAmt(deadPlsx)} PLSX{deadUsd != null ? ` · ≈${money(deadUsd)}` : ""}
          </span>
        ) : frame === "atl" && low != null ? (
          <span className="tape-fine">{quote === "pls" ? "Sampled low" : "Low"} {formatTapeQuote(low.price, quote)}</span>
        ) : (
          <span className="tape-fine">
            {cell?.volume24 != null ? `Vol ${money(cell.volume24)}` : ""}
            {cell?.liquidityUsd != null ? ` · Liq ${money(cell.liquidityUsd)}` : ""}
          </span>
        )}
      </div>
      <TapeChart bars={bars} height={featured ? 380 : 72} draw={quote === "pls" ? "line" : draw} color={COIN_COLOR[coin.id]} markAtl={frame === "atl"} />
    </div>
  );
}
