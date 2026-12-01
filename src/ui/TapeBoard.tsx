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
  priceNative: number | null;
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
  if (unit !== "pls" || isPls || pls.length < 2 || bars.length < 2) return bars;
  const scale = [...pls].sort((a, b) => a.t - b.t);
  return bars.map((bar) => {
    let i = 0;
    while (i + 1 < scale.length && scale[i + 1].t <= bar.t) i += 1;
    const px = scale[i].c;
    if (!(px > 0)) return bar;
    return { t: bar.t, o: bar.o / px, h: bar.h / px, l: bar.l / px, c: bar.c / px };
  });
}

export function TapeBoard({
  draw,
  frame,
  openId,
  onOpen,
  expand = true,
  quote = "usd",
  burnedPlsx = null,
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
  burnedPlsx?: number | null;
  filter?: string;
  sort?: TapeSort;
}) {
  const [cells, setCells] = useState<Record<string, Cell>>(() => {
    const charts = peekTapeCharts(frame);
    const spots = peekTapeSpots();
    if (!charts && !spots) return {};
    const next: Record<string, Cell> = {};
    for (const coin of TAPE_PAIRS) {
      const bars = charts?.[coin.id] ?? [];
      const spot = spots?.[coin.id];
      if (!bars.length && !spot) continue;
      next[coin.id] = {
        priceUsd: spot?.priceUsd ?? null,
        priceNative: spot?.priceNative ?? null,
        change24: spot?.change24 ?? null,
        volume24: spot?.volume24 ?? null,
        liquidityUsd: spot?.liquidityUsd ?? null,
        bars,
      };
    }
    return next;
  });

  useEffect(() => {
    let cancelled = false;
    const merge = (patch: (prev: Cell | undefined, coinId: string) => Cell) => {
      if (cancelled) return;
      setCells((prev) => {
        const next = { ...prev };
        for (const coin of TAPE_PAIRS) next[coin.id] = patch(prev[coin.id], coin.id);
        return next;
      });
    };
    void loadTapeSpots(TAPE_PAIRS)
      .then((spots) => {
        merge((prev, id) => ({
          priceUsd: spots[id]?.priceUsd ?? prev?.priceUsd ?? null,
          priceNative: spots[id]?.priceNative ?? prev?.priceNative ?? null,
          change24: spots[id]?.change24 ?? prev?.change24 ?? null,
          volume24: spots[id]?.volume24 ?? prev?.volume24 ?? null,
          liquidityUsd: spots[id]?.liquidityUsd ?? prev?.liquidityUsd ?? null,
          bars: prev?.bars ?? [],
        }));
      })
      .catch(() => {});
    void loadTapeCharts(TAPE_PAIRS, frame)
      .then((charts) => {
        merge((prev, id) => ({
          priceUsd: prev?.priceUsd ?? null,
          priceNative: prev?.priceNative ?? null,
          change24: prev?.change24 ?? null,
          volume24: prev?.volume24 ?? null,
          liquidityUsd: prev?.liquidityUsd ?? null,
          bars: charts[id]?.length ? charts[id] : prev?.bars ?? [],
        }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [frame]);

  const open = TAPE_PAIRS.find((c) => c.id === openId) ?? null;
  const openCell = open ? cells[open.id] : undefined;
  const plsBars = cells.pls?.bars ?? [];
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
        range: range ?? cell?.change24 ?? 0,
        vol: cell?.volume24 ?? 0,
      };
    });
    if (sort === "volume") scored.sort((a, b) => b.vol - a.vol);
    else if (sort === "gainers") scored.sort((a, b) => b.range - a.range);
    else scored.sort((a, b) => a.range - b.range);
    const rest = scored.map((s) => s.coin);
    if (!q) {
      const pls = rest.find((c) => c.id === "pls");
      if (pls) return [pls, ...rest.filter((c) => c.id !== "pls")];
    }
    return rest;
  }, [cells, plsBars, q, quote, sort]);

  return (
    <div className="tape-board nodrag nowheel">
      <div className="tape-grid">
        {ordered.map((coin) => (
          <TapeTile
            key={coin.id}
            coin={coin}
            cell={cells[coin.id]}
            draw={draw}
            frame={frame}
            open={coin.id === openId}
            expand={expand}
            quote={quote}
            plsUsd={plsUsd}
            bars={scaleBars(cells[coin.id]?.bars ?? [], plsBars, quote, coin.id === "pls")}
            burnedPlsx={coin.id === "plsx" ? burnedPlsx : null}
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
                ? `  ${openCell.change24 > 0 ? "+" : ""}${openCell.change24.toFixed(1)}%`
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
            draw={draw}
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
    if (cell?.priceNative != null && coin.wplsQuoted) {
      return formatTapeQuote(cell.priceNative, "pls");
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
  burnedPlsx,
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
  burnedPlsx: number | null;
  featured: boolean;
  onOpen: () => void;
}) {
  const range = rangeChangePct(bars);
  const ch = range ?? cell?.change24;
  const low = seriesLow(bars);
  const burnedUsd =
    burnedPlsx != null && cell?.priceUsd != null ? burnedPlsx * cell.priceUsd : null;
  const lowUnit: TapeQuoteUnit =
    quote === "pls" && coin.id !== "pls" && plsUsd != null && plsUsd > 0 ? "pls" : "usd";
  const lowPrice =
    low == null
      ? null
      : lowUnit === "pls" && plsUsd != null && plsUsd > 0
        ? low.price / plsUsd
        : low.price;
  return (
    <div
      className={`tape-tile${open ? " open" : ""}${featured ? " featured" : ""}${!cell ? " tape-tile-pending" : ""}`}
      onClick={expand ? onOpen : undefined}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpen();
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
            {range != null && frame !== "hour" ? (
              <span className="tape-range-tag"> {frame === "atl" ? "atl" : "range"}</span>
            ) : null}
          </span>
        </div>
      </div>
      <div className="tape-actions">
        <a
          className="tape-pill"
          href={BUY_HREF[coin.id] ?? "https://app.pulsex.com"}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
        >
          Buy
        </a>
        <a
          className="tape-pill"
          href={dexScreenerPairUrl(coin.pair)}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
        >
          Trade
        </a>
        {burnedUsd != null && burnedPlsx != null ? (
          <span className="tape-burn" title="PLSX at the dead address">
            Dead {money(burnedUsd)} · {tokenAmt(burnedPlsx)}
          </span>
        ) : frame === "atl" && lowPrice != null ? (
          <span className="tape-fine">Low {formatTapeQuote(lowPrice, lowUnit)}</span>
        ) : (
          <span className="tape-fine">
            {cell?.volume24 != null ? `Vol ${money(cell.volume24)}` : ""}
            {cell?.liquidityUsd != null ? ` · Liq ${money(cell.liquidityUsd)}` : ""}
          </span>
        )}
      </div>
      <TapeChart bars={bars} draw={draw} color={COIN_COLOR[coin.id]} markAtl={frame === "atl"} />
    </div>
  );
}
