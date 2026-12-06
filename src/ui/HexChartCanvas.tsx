import { useEffect, useRef } from "react";
import type { UTCTimestamp } from "lightweight-charts";
import type { HexChartBar } from "../lib/hexChartFeed";
import { mountLenaCandles } from "../vendor/lena-view/candles";

type Props = {
  bars: HexChartBar[];
  logScale?: boolean;
  height?: number;
  label?: string;
};

export function HexChartCanvas({ bars, logScale = true, height = 320, label = "HEX candlestick chart" }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ReturnType<typeof mountLenaCandles> | null>(null);

  useEffect(() => {
    if (!hostRef.current) return;
    const chart = mountLenaCandles(hostRef.current);
    chartRef.current = chart;
    return () => {
      chart.remove();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    chartRef.current?.setLogScale(logScale);
  }, [logScale]);

  useEffect(() => {
    chartRef.current?.setBars(bars.length < 2 ? [] : bars.map((bar) => ({
      time: bar.t as UTCTimestamp,
      open: bar.o,
      high: bar.h,
      low: bar.l,
      close: bar.c,
    })));
  }, [bars]);

  return (
    <div
      ref={hostRef}
      className="hex-chart-canvas nodrag nowheel"
      style={{ height, width: "100%" }}
      role="img"
      aria-label={label}
    />
  );
}
