import { lazy, Suspense, useState, type ComponentType, type ReactNode } from "react";
import { fixtureBars } from "./lenaFixture";
import { downloadJson } from "../desk/deskPersist";
import type { WalkPackChart } from "../modules/walkPack";
import "./lenaHost.css";

const fixture = {
  bars: fixtureBars, symbol: "DEMO", interval: "1m", chartStyle: "candles",
  indicators: [], drawings: [], tool: "cursor", autoScale: true,
  logScale: false, pctScale: false, invertScale: false, live: false,
};

// Vite omits the optional chunk when the packaged chart entry is absent.
const charts = import.meta.glob<{ LenaChart: ComponentType<Omit<typeof fixture, keyof WalkPackChart> & WalkPackChart> }>(
  "/node_modules/lena-view/dist/lib/chart.js",
);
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

export function LenaViewHost({ children, chart }: { children?: ReactNode; chart?: WalkPackChart }) {
  const [open, setOpen] = useState(false);
  const { symbol, interval, bars } = chart ?? fixture;
  return (
    <details className="nodrag" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Lena View</summary>
      <section className="desk-lena" aria-label="Lena View chart">
        {children ?? (open && <>
          <p className="hint">{chart
            ? `Pack snapshot · ${chart.symbol} · ${chart.interval} · ${chart.bars.length} bars · last close ${chart.bars[chart.bars.length - 1].close}`
            : "Demo fixture · four one-minute OHLCV bars"}</p>
          <button type="button" onClick={() => downloadJson(
            { symbol, interval, bars, source: chart ? "walk-pack" : "demo-fixture" },
            "lena-bars.json",
          )}>Download bars (JSON)</button>
          <Suspense fallback={<p>Loading Lena chart…</p>}><Chart {...fixture} {...chart} /></Suspense>
        </>)}
      </section>
    </details>
  );
}
