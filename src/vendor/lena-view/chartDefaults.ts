import {
  ColorType,
  CrosshairMode,
  type ChartOptions,
  type DeepPartial,
} from "lightweight-charts";

/**
 * Shared LW Charts chrome — grid, price scale, time/date axis, crosshair.
 * Import this when embedding Lena View so your app gets the same look without
 * copying createChart options.
 */
export const LENA_CHART_DEFAULTS: DeepPartial<ChartOptions> = {
  autoSize: true,
  layout: {
    background: { type: ColorType.Solid, color: "#000000" },
    textColor: "#787b86",
    fontSize: 11,
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, Ubuntu, sans-serif',
    attributionLogo: true,
  },
  grid: {
    vertLines: { color: "rgba(42,46,57,0.65)" },
    horzLines: { color: "rgba(42,46,57,0.65)" },
  },
  crosshair: {
    mode: CrosshairMode.Normal,
    vertLine: {
      color: "rgba(178,181,190,0.45)",
      width: 1,
      style: 3,
      labelBackgroundColor: "#7c4dff",
    },
    horzLine: {
      color: "rgba(178,181,190,0.45)",
      width: 1,
      style: 3,
      labelBackgroundColor: "#7c4dff",
    },
  },
  rightPriceScale: {
    borderColor: "#2a2e39",
    scaleMargins: { top: 0.05, bottom: 0.08 },
  },
  timeScale: {
    borderColor: "#2a2e39",
    timeVisible: true,
    secondsVisible: false,
    rightOffset: 8,
    minBarSpacing: 0.5,
  },
  handleScroll: {
    mouseWheel: true,
    pressedMouseMove: true,
    horzTouchDrag: true,
    vertTouchDrag: true,
  },
  handleScale: {
    mouseWheel: true,
    pinch: true,
    axisPressedMouseMove: true,
    axisDoubleClickReset: true,
  },
};

export function mergeChartOptions(
  ...layers: Array<DeepPartial<ChartOptions> | undefined>
): DeepPartial<ChartOptions> {
  const out: DeepPartial<ChartOptions> = {};
  for (const layer of layers) {
    if (!layer) continue;
    deepMerge(out as Record<string, unknown>, layer as Record<string, unknown>);
  }
  return out;
}

function deepMerge(target: Record<string, unknown>, src: Record<string, unknown>) {
  for (const [k, v] of Object.entries(src)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const cur = target[k];
      const base =
        cur && typeof cur === "object" && !Array.isArray(cur)
          ? (cur as Record<string, unknown>)
          : {};
      target[k] = base;
      deepMerge(base, v as Record<string, unknown>);
    } else {
      target[k] = v;
    }
  }
}
