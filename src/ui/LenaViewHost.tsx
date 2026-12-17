import { lazy, Suspense, useState, type ComponentType, type ReactNode } from "react";
import { fixtureBars } from "./lenaFixture";
import { downloadJson } from "../desk/deskPersist";
import type { WalkPackChart } from "../modules/walkPack";

if (typeof document !== "undefined") {
  void import("./lenaHost.css");
}

const fixture = {
  bars: fixtureBars, symbol: "DEMO", interval: "1m", chartStyle: "candles",
  indicators: [], drawings: [], tool: "cursor", autoScale: true,
  logScale: false, pctScale: false, invertScale: false, live: false,
};

type LenaChartModule = {
  LenaChart: ComponentType<Omit<typeof fixture, keyof WalkPackChart> & WalkPackChart>;
};

// Vite omits the optional chunk when the packaged chart entry is absent.
let charts: Record<string, () => Promise<LenaChartModule>> = {};
try {
  charts = import.meta.glob<LenaChartModule>(
    "/node_modules/lena-view/dist/lib/chart.js",
  );
} catch {
  /* Outside Vite (e.g. Node smoke checks), import.meta.glob is unavailable. */
}
const loadChart = Object.values(charts)[0];
function Unavailable() {
  return <p className="hint">Lena chart unavailable. Install the built lena-view 0.1.0 package to display the chart.</p>;
}
const Chart = loadChart ? lazy(async () => {
  try {
    const module = await loadChart();
    return { default: module.LenaChart ?? Unavailable };
  } catch {
    return { default: Unavailable };
  }
}) : Unavailable;

export function LenaViewHost({ children, chart, source = "walk-pack" }: {
  children?: ReactNode;
  chart?: WalkPackChart;
  /** Optional soft host label — charting is not a desk product requirement. */
  source?: "walk-pack" | "portfolio";
}) {
  const [open, setOpen] = useState(false);
  const { symbol, interval, bars } = chart ?? fixture;
  const lastBar = chart?.bars[chart.bars.length - 1];
  return (
    <details className="nodrag" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>{source === "portfolio" ? "Portfolio value history (optional)" : "Lena View (optional)"}</summary>
      <section className="desk-lena" aria-label="Optional chart host">
        {children ?? (open && <>
          <p className="hint">{chart
            ? `${source === "portfolio" ? "Session scans" : "Pack snapshot"} · ${chart.symbol} · ${chart.interval} · ${chart.bars.length} bars${lastBar ? ` · last close ${lastBar.close}` : ""}`
            : "Demo fixture · four one-minute OHLCV bars · external charts preferred"}</p>
          <button type="button" onClick={() => void downloadJson(
            { symbol, interval, bars, source: chart ? source : "demo-fixture" },
            "lena-bars.json",
            { sources: ["lena-bars", chart ? source : "demo-fixture"] },
          )}>Download bars (JSON)</button>
          <Suspense fallback={<p>Loading Lena chart…</p>}><Chart {...fixture} {...chart} /></Suspense>
        </>)}
      </section>
    </details>
  );
}
