/**
 * Modular HEX chart — hexchart.com data (CoinTrader / CoinMarketCap) + Lightweight Charts.
 */
import { useCallback, useEffect, useState, type ComponentType } from "react";
import {
  HEX_CHART_PAIRS,
  HEX_CHART_RESOLUTIONS,
  clearHexChartCache,
  fetchHexChartHistory,
  fetchHexChartTicker,
  formatHexChartPrice,
  hexChartPageUrl,
  type HexChartBar,
  type HexChartPair,
  type HexChartResolution,
  type HexChartTicker,
} from "../lib/hexChartFeed";

type CanvasProps = {
  bars: HexChartBar[];
  logScale?: boolean;
  height?: number;
};

type Props = {
  /** Start open (HEX front defaults true). */
  defaultOpen?: boolean;
  height?: number;
};

function lastBarDateLabel(bars: HexChartBar[]): string | null {
  const last = bars[bars.length - 1];
  if (!last || !Number.isFinite(last.t)) return null;
  const d = new Date(last.t * 1000);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

export function HexChartPanel({ defaultOpen = true, height = 300 }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const [pair, setPair] = useState<HexChartPair>("USD");
  const [resolution, setResolution] = useState<HexChartResolution>("1D");
  const [logScale, setLogScale] = useState(true);
  const [bars, setBars] = useState<HexChartBar[]>([]);
  const [ticker, setTicker] = useState<HexChartTicker | null>(null);
  const [source, setSource] = useState<"live" | "snapshot" | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [Canvas, setCanvas] = useState<ComponentType<CanvasProps> | null>(
    null,
  );

  useEffect(() => {
    if (!open || Canvas) return;
    let cancelled = false;
    void import("./HexChartCanvas").then((m) => {
      if (!cancelled) setCanvas(() => m.HexChartCanvas);
    });
    return () => {
      cancelled = true;
    };
  }, [Canvas, open]);

  const load = useCallback(async () => {
    setBusy(true);
    setErr(null);
    try {
      const [hist, tick] = await Promise.all([
        fetchHexChartHistory(pair, resolution),
        fetchHexChartTicker(pair),
      ]);
      setBars(hist.bars);
      setSource(hist.source);
      setTicker(tick);
    } catch (e) {
      setBars([]);
      setSource(null);
      setErr(e instanceof Error ? e.message : "chart load failed");
    } finally {
      setBusy(false);
    }
  }, [pair, resolution]);

  useEffect(() => {
    if (!open) return;
    void load();
  }, [open, load]);

  const price =
    ticker?.price ?? (bars.length ? bars[bars.length - 1]!.c : null);

  return (
    <div className="hex-chart-panel nodrag nowheel">
      <div className="hex-chart-toolbar">
        <button
          type="button"
          className="hex-chart-toggle"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Hide chart" : "HEX chart"}
        </button>
        {open ? (
          <>
            <div className="hex-chart-pairs" role="tablist" aria-label="Quote pair">
              {HEX_CHART_PAIRS.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={pair === p}
                  className={pair === p ? "on" : undefined}
                  onClick={() => setPair(p)}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="hex-chart-res" role="tablist" aria-label="Resolution">
              {HEX_CHART_RESOLUTIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={resolution === r.id}
                  className={resolution === r.id ? "on" : undefined}
                  onClick={() => setResolution(r.id)}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={logScale ? "hex-chart-log on" : "hex-chart-log"}
              onClick={() => setLogScale((v) => !v)}
              title="Log scale"
            >
              Log
            </button>
            <button
              type="button"
              className="hex-chart-refresh"
              disabled={busy}
              onClick={() => {
                clearHexChartCache();
                void load();
              }}
            >
              {busy ? "…" : "↻"}
            </button>
          </>
        ) : null}
      </div>

      {open ? (
        <>
          <div className="hex-chart-meta">
            <strong>HEX/{pair}</strong>
            {price != null ? (
              <span className="hex-chart-price">
                {formatHexChartPrice(price, pair)}
              </span>
            ) : null}
            <span className="muted">
              {source === "live"
                ? "live · CoinMarketCap via CoinTrader"
                : source === "snapshot"
                  ? "snapshot · CoinMarketCap · stale until ↻"
                  : busy
                    ? "loading…"
                    : ""}
            </span>
            {lastBarDateLabel(bars) ? (
              <span className="muted" title="Last candle time (UTC date)">
                last bar {lastBarDateLabel(bars)}
              </span>
            ) : null}
            {source === "snapshot" ? (
              <span className="hint warn">stale snapshot</span>
            ) : null}
            <a
              className="hex-chart-ext"
              href={hexChartPageUrl(pair)}
              target="_blank"
              rel="noopener noreferrer"
              title="Open hexchart.com"
            >
              hexchart.com
            </a>
          </div>
          {err ? <div className="hint hex-err">{err}</div> : null}
          {bars.length >= 2 && Canvas ? (
            <Canvas bars={bars} logScale={logScale} height={height} />
          ) : !err ? (
            <div className="hex-chart-loading" style={{ height }}>
              {busy || (open && !Canvas)
                ? "Loading candles…"
                : "No bars"}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
