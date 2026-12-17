import { useEffect, useRef } from "react";
import type { CandlestickData, UTCTimestamp } from "lightweight-charts";
import type { HexChartBar } from "../lib/hexChartFeed";
import { mountLenaCandles } from "../vendor/lena-view/candles";

type Props = {
  bars: HexChartBar[];
  logScale?: boolean;
  height?: number;
  label?: string;
};

function sanitizeCandles(bars: HexChartBar[], requirePositive: boolean): CandlestickData[] {
  const valid: HexChartBar[] = [];
  for (const bar of bars) {
    if (
      !bar ||
      !Number.isFinite(bar.t) ||
      bar.t <= 0 ||
      !Number.isFinite(bar.o) ||
      !Number.isFinite(bar.h) ||
      !Number.isFinite(bar.l) ||
      !Number.isFinite(bar.c)
    ) {
      continue;
    }
    if (requirePositive && !(bar.o > 0 && bar.h > 0 && bar.l > 0 && bar.c > 0)) {
      continue;
    }
    valid.push(bar);
  }
  if (valid.length < 2) return [];
  valid.sort((a, b) => a.t - b.t);
  const out: CandlestickData[] = [];
  for (const bar of valid) {
    const t = Math.trunc(bar.t) as UTCTimestamp;
    const high = Math.max(bar.o, bar.h, bar.l, bar.c);
    const low = Math.min(bar.o, bar.h, bar.l, bar.c);
    const candle: CandlestickData = {
      time: t,
      open: bar.o,
      high,
      low,
      close: bar.c,
    };
    if (out.length > 0 && out[out.length - 1]!.time === t) {
      out[out.length - 1] = candle;
    } else {
      out.push(candle);
    }
  }
  return out.length < 2 ? [] : out;
}

export function HexChartCanvas({ bars, logScale = true, height = 320, label = "HEX candlestick chart" }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ReturnType<typeof mountLenaCandles> | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let chart: ReturnType<typeof mountLenaCandles> | null = null;
    try {
      chart = mountLenaCandles(host);
      chartRef.current = chart;
    } catch {
      chartRef.current = null;
      return;
    }
    return () => {
      chartRef.current = null;
      try {
        chart?.remove();
      } catch {
        /* already disposed */
      }
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    try {
      chart.setLogScale(logScale);
      chart.setBars(sanitizeCandles(bars, logScale));
    } catch {
      /* keep host dark if chart rejects malformed series */
    }
  }, [bars, logScale]);

  const safeHeight = Number.isFinite(height) && height > 40 ? height : 320;

  return (
    <div
      ref={hostRef}
      className="hex-chart-canvas nodrag nowheel"
      style={{ height: safeHeight, width: "100%", background: "#000" }}
      role="img"
      aria-label={label}
    />
  );
}
