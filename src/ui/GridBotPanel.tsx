import { useEffect, useMemo, useState } from "react";
import { planGrid } from "../chain/gridPlan";
import { formatTapePrice, loadTapeSpot } from "../lib/tapeFeed";
import { TAPE_PAIRS } from "../modules/tapePairs";

const PAIRS = TAPE_PAIRS.filter((p) =>
  ["pls", "hex", "plsx", "inc", "weth"].includes(p.id),
);

export function GridBotPanel() {
  const [pairId, setPairId] = useState(PAIRS[0]?.id ?? "pls");
  const [spacing, setSpacing] = useState(2);
  const [levels, setLevels] = useState(4);
  const [budget, setBudget] = useState(1000);
  const [mid, setMid] = useState<number | null>(null);
  const [error, setError] = useState("");

  const pair = PAIRS.find((p) => p.id === pairId) ?? PAIRS[0];

  useEffect(() => {
    if (!pair) return;
    let cancel = false;
    setError("");
    loadTapeSpot(pair.pair, pair.side)
      .then((spot) => {
        if (cancel) return;
        setMid(spot.priceUsd);
        if (spot.priceUsd == null) setError("No price");
      })
      .catch((err: unknown) => {
        if (cancel) return;
        setMid(null);
        setError(err instanceof Error ? err.message : "Price failed");
      });
    return () => {
      cancel = true;
    };
  }, [pair]);

  const rows = useMemo(
    () => (mid == null ? [] : planGrid(mid, spacing, levels, budget)),
    [mid, spacing, levels, budget],
  );

  return (
    <div className="nodrag nowheel">
      <label className="treasure-field">
        <span>Pair</span>
        <select value={pairId} onChange={(e) => setPairId(e.target.value)}>
          {PAIRS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.symbol}
            </option>
          ))}
        </select>
      </label>
      <label className="treasure-field">
        <span>Step %</span>
        <select
          value={spacing}
          onChange={(e) => setSpacing(Number(e.target.value))}
        >
          {[1, 2, 5].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label className="treasure-field">
        <span>Rungs</span>
        <select
          value={levels}
          onChange={(e) => setLevels(Number(e.target.value))}
        >
          {[3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label className="treasure-field">
        <span>Budget $</span>
        <input
          type="number"
          min={1}
          value={budget}
          onChange={(e) => setBudget(Number(e.target.value))}
        />
      </label>
      <p className="meta">
        {mid != null
          ? `Live mid ${formatTapePrice(mid)} · plan-only (no signature)`
          : "Loading live price…"}
        {error ? ` · ${error}` : ""}
      </p>
      <div className="hint law">
        Next buy / sell in coin $ from the live tape feed — still plan-only.
      </div>
      <div className="grid-bot-rows">
        {rows.map((row) => (
          <div
            key={`${row.side}-${row.price}`}
            className={`grid-bot-row ${row.side}`}
          >
            <span>{row.side === "buy" ? "Buy" : "Sell"}</span>
            <span>{formatTapePrice(row.price)}</span>
            <span>${Math.round(row.usd)}</span>
            <span className="hint">
              ≈{(row.usd / row.price).toFixed(4)} coin
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
