/**
 * Candlestick canvas — TradingView Lightweight Charts (Apache-2.0).
 * Attribution: TradingView Lightweight Charts™.
 */
import { useEffect, useRef } from "react";
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  PriceScaleMode,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import type { HexChartBar } from "../lib/hexChartFeed";

type Props = {
  bars: HexChartBar[];
  logScale?: boolean;
  height?: number;
  label?: string;
};

function toCandle(bars: HexChartBar[]): CandlestickData<Time>[] {
  return bars.map((b) => ({
    time: b.t as UTCTimestamp,
    open: b.o,
    high: b.h,
    low: b.l,
    close: b.c,
  }));
}

export function HexChartCanvas({ bars, logScale = true, height = 320, label = "HEX candlestick chart" }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const chart = createChart(el, {
      autoSize: true,
      height,
      layout: {
        background: { type: ColorType.Solid, color: "#0b0f14" },
        textColor: "#9aa4b2",
        attributionLogo: true,
      },
      grid: {
        vertLines: { color: "rgba(255,255,255,0.05)" },
        horzLines: { color: "rgba(255,255,255,0.05)" },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: {
        borderVisible: false,
        mode: logScale ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#3dd68c",
      downColor: "#ff5d73",
      borderUpColor: "#3dd68c",
      borderDownColor: "#ff5d73",
      wickUpColor: "#3dd68c",
      wickDownColor: "#ff5d73",
      priceFormat: { type: "price", precision: 8, minMove: 0.00000001 },
    });

    chartRef.current = chart;
    seriesRef.current = series;

    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [height]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.priceScale("right").applyOptions({
      mode: logScale ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
    });
  }, [logScale]);

  useEffect(() => {
    const series = seriesRef.current;
    const chart = chartRef.current;
    if (!series || !chart) return;
    if (bars.length < 2) {
      series.setData([]);
      return;
    }
    series.setData(toCandle(bars));
    chart.timeScale().fitContent();
  }, [bars]);

  useEffect(() => {
    const el = hostRef.current;
    const chart = chartRef.current;
    if (!el || !chart || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      chart.applyOptions({ width: el.clientWidth, height });
      chart.timeScale().fitContent();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [height, bars.length]);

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
