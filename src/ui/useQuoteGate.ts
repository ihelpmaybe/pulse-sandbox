import { useEffect, useState } from "react";
import { useStore } from "@xyflow/react";
import { quoteCooldownSec } from "../lib/polite";
import type { TradeLastQuote, TradeVenue } from "../modules/trade";

/** Seconds left on gateQuote cool-down for a venue Quote button. */
export function useQuoteGate(venue: string): number {
  const [waitSec, setWaitSec] = useState(() => quoteCooldownSec(venue));

  useEffect(() => {
    const tick = () => setWaitSec(quoteCooldownSec(venue));
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [venue]);

  return waitSec;
}

/** Compact age for quote / gas / pool faces. */
export function formatAgeLabel(at: number, now = Date.now()): string {
  const s = Math.max(0, Math.floor((now - at) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

/** Node `lastQuote` stamp age — ignores foreign venueId stamps. */
export function useDeskTradeLastQuote(
  nodeId: string,
  venueId: TradeVenue["id"],
): { stamp: TradeLastQuote | null; age: string | null } {
  const stamp = useStore((s) => {
    const n = s.nodeLookup.get(nodeId);
    const lq = (n?.data as { lastQuote?: TradeLastQuote | null } | undefined)
      ?.lastQuote;
    if (!lq?.at) return null;
    if (lq.venueId && lq.venueId !== venueId) return null;
    return lq;
  });
  const [, tick] = useState(0);
  useEffect(() => {
    if (!stamp?.at) return;
    const id = window.setInterval(() => tick((n) => n + 1), 5_000);
    return () => window.clearInterval(id);
  }, [stamp?.at]);
  const age = stamp?.at != null ? formatAgeLabel(stamp.at) : null;
  return { stamp, age };
}

/** Clear local quote UI when node stamp is gone or foreign. */
export function useSyncTradeLastQuote(
  nodeId: string,
  venueId: TradeVenue["id"],
  onClear: () => void,
): void {
  const raw = useStore((s) => {
    const n = s.nodeLookup.get(nodeId);
    return (n?.data as { lastQuote?: TradeLastQuote | null } | undefined)
      ?.lastQuote ?? null;
  });
  useEffect(() => {
    if (!raw) {
      onClear();
      return;
    }
    if (raw.venueId && raw.venueId !== venueId) onClear();
  }, [onClear, raw, venueId]);
}
