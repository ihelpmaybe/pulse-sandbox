import { useEffect, useState } from "react";
import {
  formatTapePrice,
  loadTapeCharts,
  loadTapeSpots,
  peekTapeCharts,
  type TapeBar,
  type TapeFrame,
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
};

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

export function TapeBoard({
  draw,
  frame,
  openId,
  onOpen,
  expand = true,
}: {
  draw: TapeDraw;
  frame: TapeFrame;
  openId: string | null;
  onOpen: (id: string) => void;
  /** Desk tile opens a bigger chart. The homepage does not. */
  expand?: boolean;
}) {
  const [cells, setCells] = useState<Record<string, Cell>>(() => {
    const charts = peekTapeCharts(frame);
    if (!charts) return {};
    const next: Record<string, Cell> = {};
    for (const coin of TAPE_PAIRS) {
      const bars = charts[coin.id];
      if (!bars?.length) continue;
      next[coin.id] = {
        priceUsd: null,
        change24: null,
        volume24: null,
        liquidityUsd: null,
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

  return (
    <div className="tape-board nodrag nowheel">
      <div className="tape-grid">
        {TAPE_PAIRS.map((coin) => (
          <TapeTile
            key={coin.id}
            coin={coin}
            cell={cells[coin.id]}
            draw={draw}
            open={coin.id === openId}
            expand={expand}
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
              {openCell.priceUsd != null ? formatTapePrice(openCell.priceUsd) : "—"}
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
          <TapeChart bars={openCell.bars} draw={draw} height={220} />
          <div className="tape-fine">
            24h vol {money(openCell.volume24)} · liq {money(openCell.liquidityUsd)}
            {openCell.error ? ` · ${openCell.error}` : ""}
          </div>
        </div>
      ) : null}
    </div>
  );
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
  open,
  expand,
  onOpen,
}: {
  coin: TapePair;
  cell: Cell | undefined;
  draw: TapeDraw;
  open: boolean;
  expand: boolean;
  onOpen: () => void;
}) {
  const ch = cell?.change24;
  return (
    <div
      className={`tape-tile${open ? " open" : ""}`}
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
            <span className="tape-name">{coin.name}</span>
          </span>
        </div>
        <div className="tape-quote">
          <div className="tape-px">
            {cell?.priceUsd != null ? formatTapePrice(cell.priceUsd) : "…"}
          </div>
          <span className={deltaClass(ch ?? null)}>
            {ch == null ? "" : `${ch > 0 ? "+" : ""}${ch.toFixed(1)}%`}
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
        <span className="tape-fine">
          {cell?.volume24 != null ? `Vol ${money(cell.volume24)}` : ""}
          {cell?.liquidityUsd != null ? ` · Liq ${money(cell.liquidityUsd)}` : ""}
        </span>
      </div>
      <TapeChart bars={cell?.bars ?? []} draw={draw} color={COIN_COLOR[coin.id]} />
    </div>
  );
}
