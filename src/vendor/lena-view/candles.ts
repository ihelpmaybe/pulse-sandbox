/** Candle-only adapter for the Lena View 0.1.0 chart defaults and rebuildSeries palette. */
import { CandlestickSeries, PriceScaleMode, createChart, type CandlestickData } from "lightweight-charts";
import { LENA_CHART_DEFAULTS } from "./chartDefaults";

export function mountLenaCandles(host: HTMLElement) {
  const chart = createChart(host, LENA_CHART_DEFAULTS);
  const series = chart.addSeries(CandlestickSeries, {
    upColor: "#089981",
    downColor: "#f23645",
    borderUpColor: "#089981",
    borderDownColor: "#f23645",
    wickUpColor: "#089981",
    wickDownColor: "#f23645",
    priceFormat: { type: "price", precision: 8, minMove: 0.00000001 },
  });

  return {
    setBars(bars: CandlestickData[]) {
      series.setData(bars);
      chart.timeScale().fitContent();
    },
    setLogScale(enabled: boolean) {
      chart.priceScale("right").applyOptions({
        mode: enabled ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
      });
    },
    remove: () => chart.remove(),
  };
}
