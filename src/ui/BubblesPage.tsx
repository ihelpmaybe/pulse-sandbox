/**
 * Standalone Crypto Bubbles — match pulsechainstats.com/bubbles face.
 */
import { useState } from "react";
import type { BubblesMetric } from "../modules/bubbles";
import { BubblesBoard } from "./BubblesBoard";

export function BubblesPage() {
  const [metric, setMetric] = useState<BubblesMetric>("market_cap");

  return (
    <div className="bubbles-page">
      <header className="bubbles-hero">
        <p className="bubbles-hero-eyebrow">Interactive market visualization</p>
        <h1>Crypto Bubbles</h1>
        <p className="bubbles-subtitle">
          PulseChain Top 50 by market cap, 24h move, or volume. Colored by price
          change.
        </p>
        <p className="bubbles-instruction">
          Drag bubbles to explore, or double-click to pop them.
        </p>
        <nav className="bubbles-page-nav">
          <a href="./tape.html">Tape</a>
          <a href="./">Desk</a>
        </nav>
      </header>

      <section className="bubbles-section">
        <header className="bubbles-section-intro">
          <h2>PulseChain Top 50</h2>
          <p>
            Top Pulse pools from the live feed. Rank by market cap, 24h %, or
            volume. Size follows the rank metric; color is 24h direction.
          </p>
        </header>
        <BubblesBoard
          metric={metric}
          onMetric={setMetric}
          max={50}
          height={720}
          showControls
        />
      </section>
    </div>
  );
}
