/**
 * Modular HEX chart — hexchart.com data (CoinTrader / CoinMarketCap) + Lightweight Charts.
 */
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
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

type LoadedSeries = {
  pair: HexChartPair;
  resolution: HexChartResolution;
  bars: HexChartBar[];
  source: "live" | "snapshot";
  ticker: HexChartTicker | null;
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
  const [loaded, setLoaded] = useState<LoadedSeries | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [canvasErr, setCanvasErr] = useState<string | null>(null);
  const [canvasRetry, setCanvasRetry] = useState(0);
  const [Canvas, setCanvas] = useState<ComponentType<CanvasProps> | null>(
    null,
  );
  const reqIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      reqIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!open || Canvas) return;
    let cancelled = false;
    setCanvasErr(null);
    void import("./HexChartCanvas")
      .then((m) => {
        if (!cancelled && mountedRef.current) setCanvas(() => m.HexChartCanvas);
      })
      .catch(() => {
        if (!cancelled && mountedRef.current) {
          setCanvasErr("Chart module failed to load");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [Canvas, open, canvasRetry]);

  const load = useCallback(async () => {
    const reqId = ++reqIdRef.current;
    setBusy(true);
    setErr(null);
    try {
      const [hist, tick] = await Promise.all([
        fetchHexChartHistory(pair, resolution),
        fetchHexChartTicker(pair),
      ]);
      if (!mountedRef.current || reqIdRef.current !== reqId) return;
      setLoaded({
        pair,
        resolution,
        bars: hist.bars,
        source: hist.source,
        ticker: tick,
      });
    } catch (e) {
      if (!mountedRef.current || reqIdRef.current !== reqId) return;
      setLoaded(null);
      setErr(e instanceof Error ? e.message : "chart load failed");
    } finally {
      if (mountedRef.current && reqIdRef.current === reqId) {
        setBusy(false);
      }
    }
  }, [pair, resolution]);

  useEffect(() => {
    if (!open) {
      reqIdRef.current += 1;
      setBusy(false);
      return;
    }
    void load();
  }, [open, load]);

  const active =
    loaded && loaded.pair === pair && loaded.resolution === resolution
      ? loaded
      : null;
  const bars = active?.bars ?? [];
  const source = active?.source ?? null;
  const ticker = active?.ticker ?? null;
  const lastBarDate = lastBarDateLabel(bars);
  const rawPrice =
    ticker?.price ?? (bars.length ? bars[bars.length - 1]!.c : null);
  const price =
    rawPrice != null && Number.isFinite(rawPrice) ? rawPrice : null;
  const shownErr = err ?? canvasErr;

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
                if (!Canvas) setCanvasRetry((n) => n + 1);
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
            {lastBarDate ? (
              <span className="muted" title="Last candle time (UTC date)">
                last bar {lastBarDate}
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
          {shownErr ? <div className="hint hex-err">{shownErr}</div> : null}
          {bars.length >= 2 && Canvas ? (
            <Canvas bars={bars} logScale={logScale} height={height} />
          ) : !shownErr ? (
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
