/**
 * Crypto Bubbles board — PCS controls (Market Cap / 24H / Volume).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  bubblesWaitSec,
  loadBubbleBoard,
  type BubbleCoin,
} from "../lib/bubbleFeed";
import type { BubblesMetric } from "../modules/bubbles";
import { BubblesStage } from "./BubblesStage";

const METRICS: { id: BubblesMetric; label: string }[] = [
  { id: "market_cap", label: "Market Cap" },
  { id: "change_24h", label: "24H" },
  { id: "volume", label: "Volume" },
];

type Props = {
  metric: BubblesMetric;
  onMetric?: (m: BubblesMetric) => void;
  max?: number;
  height?: number;
  fill?: boolean;
  showControls?: boolean;
};

export function BubblesBoard({
  metric,
  onMetric,
  max = 50,
  height = 640,
  fill = false,
  showControls = true,
}: Props) {
  const [coins, setCoins] = useState<BubbleCoin[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [waitSec, setWaitSec] = useState(0);
  const [hover, setHover] = useState<BubbleCoin | null>(null);
  const [upCount, setUp] = useState(0);
  const [downCount, setDown] = useState(0);
  const reqIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      reqIdRef.current += 1;
    };
  }, []);

  const refresh = useCallback(
    async (force?: boolean) => {
      const reqId = ++reqIdRef.current;
      setBusy(true);
      try {
        const board = await loadBubbleBoard({ metric, max, force });
        if (!mountedRef.current || reqIdRef.current !== reqId) return;
        setCoins(board.coins);
        setNote(board.note);
        setError(board.error ?? null);
        setUp(board.upCount);
        setDown(board.downCount);
      } catch (e) {
        if (!mountedRef.current || reqIdRef.current !== reqId) return;
        setError(e instanceof Error ? e.message : "Failed to load bubble data");
      } finally {
        if (mountedRef.current && reqIdRef.current === reqId) {
          setBusy(false);
          setWaitSec(bubblesWaitSec());
        }
      }
    },
    [metric, max],
  );

  useEffect(() => {
    void refresh(true);
  }, [refresh]);

  useEffect(() => {
    if (waitSec <= 0) return;
    const id = window.setInterval(() => {
      const next = bubblesWaitSec();
      setWaitSec(next);
      if (next <= 0) window.clearInterval(id);
    }, 500);
    return () => window.clearInterval(id);
  }, [waitSec]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (bubblesWaitSec() === 0) void refresh(false);
    }, 75_000);
    return () => window.clearInterval(id);
  }, [refresh]);

  return (
    <div className={`bubbles-board nodrag${fill ? " bubbles-board-fill" : ""}`}>
      {showControls ? (
        <div className="bubbles-toolbar">
          <div className="bubbles-range" role="group" aria-label="Rank by">
            {METRICS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={metric === m.id ? "on" : ""}
                aria-pressed={metric === m.id}
                onClick={() => onMetric?.(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="bubbles-stats">
            <span className="up">{upCount} up</span>
            <span className="down">{downCount} down</span>
            <button
              type="button"
              className="bubbles-refresh"
              disabled={busy || waitSec > 0}
              onClick={() => void refresh(true)}
            >
              {busy ? "…" : waitSec > 0 ? `${waitSec}s` : "Refresh"}
            </button>
          </div>
        </div>
      ) : null}

      {coins.length === 0 && !busy ? (
        <div className="bubbles-stage bubbles-empty-wrap" style={{ height }}>
          <div className="bubbles-empty">
            {error ? error : "Loading bubble data…"}
          </div>
        </div>
      ) : (
        <BubblesStage
          coins={coins}
          metric={metric}
          height={height}
          fill={fill}
          onHover={setHover}
        />
      )}

      <div className="bubbles-foot">
        <span className="bubbles-note">
          {hover
            ? `${hover.symbol} · ${hover.name}`
            : busy && !coins.length
              ? "Loading bubble data…"
              : note}
        </span>
        {error && coins.length > 0 ? (
          <span className="bubbles-warn">{error}</span>
        ) : null}
      </div>
    </div>
  );
}
