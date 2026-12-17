/**
 * Fee Map hook — pull hops from desk nodes and apply gas planning hints.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Node } from "@xyflow/react";
import type { Corridor } from "../fees/types";
import { pullCorridorHopsFromDesk } from "../fees/fromDesk";
import { scanDeskQuoteFreshness } from "../fees/deskQuoteScan";
import {
  onrampHonestyPullHint,
  stampsAppliedHint,
  venueMismatchPullHint,
} from "../fees/livePull";
import {
  applyGasHintToCorridor,
  fetchPlsUsdHint,
  type PlsUsdHint,
} from "../fees/gasHintApply";
import { fetchGasLive } from "../lib/gasLive";

type SyncCorridor = (
  next: Partial<Corridor> | Corridor | ((c: Corridor) => Corridor),
) => void;

export function useFeeMapDeskPull(
  getNodes: () => Node[],
  syncCorridor: SyncCorridor,
  rpcUrl: string,
) {
  const [pullNotes, setPullNotes] = useState<string[] | null>(null);
  const [stampHint, setStampHint] = useState<string | null>(null);
  const [lastPulledQuoteAt, setLastPulledQuoteAt] = useState(0);
  const [gasBusy, setGasBusy] = useState(false);
  const [gasPlsUsd, setGasPlsUsd] = useState<PlsUsdHint | null>(null);
  const [pullToast, setPullToast] = useState<string | null>(null);
  const pullToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const gasReqIdRef = useRef(0);
  const syncRef = useRef(syncCorridor);

  useEffect(() => {
    syncRef.current = syncCorridor;
  }, [syncCorridor]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      gasReqIdRef.current += 1;
      if (pullToastTimer.current) {
        clearTimeout(pullToastTimer.current);
        pullToastTimer.current = null;
      }
    };
  }, []);

  useEffect(() => {
    // Cancel any in-flight gas pull from a previous RPC URL.
    gasReqIdRef.current += 1;
    setGasBusy(false);
  }, [rpcUrl]);

  const pullFromDesk = useCallback(() => {
    const nodes = getNodes();
    const pulled = pullCorridorHopsFromDesk(nodes);
    setPullNotes(pulled.notes.length ? pulled.notes : null);
    if (pullToastTimer.current) {
      clearTimeout(pullToastTimer.current);
      pullToastTimer.current = null;
    }
    if (!pulled.found) {
      setPullToast(null);
      setStampHint(null);
      return;
    }
    const stampLine = stampsAppliedHint(pulled.pullMeta);
    const mismatchLine = venueMismatchPullHint(pulled.pullMeta);
    const honestyLine = onrampHonestyPullHint(pulled.pullMeta);
    setStampHint(stampLine);
    const alertBits = [mismatchLine, honestyLine].filter(Boolean);
    const toastLine = alertBits.length
      ? `${stampLine ?? "Pulled"} · ${alertBits.join(" · ")}`
      : (stampLine ?? "Pulled · fee packs only");
    setPullToast(toastLine);
    pullToastTimer.current = setTimeout(() => {
      if (!mountedRef.current) return;
      setPullToast((cur) => (cur === toastLine ? null : cur));
      pullToastTimer.current = null;
    }, alertBits.length ? 3200 : 1500);
    const fresh = scanDeskQuoteFreshness(nodes);
    if (fresh.maxQuoteAt > 0) setLastPulledQuoteAt(fresh.maxQuoteAt);
    syncRef.current((c) => ({
      ...c,
      hops: pulled.hops,
    }));
  }, [getNodes]);

  const pullGasPlanning = useCallback(async () => {
    const reqId = (gasReqIdRef.current += 1);
    setGasBusy(true);
    try {
      const snap = await fetchGasLive(rpcUrl);
      if (!mountedRef.current || gasReqIdRef.current !== reqId) return;
      if (!snap.ok) return;
      const plsUsd = await fetchPlsUsdHint();
      if (!mountedRef.current || gasReqIdRef.current !== reqId) return;
      setGasPlsUsd(plsUsd);
      syncRef.current((c) => applyGasHintToCorridor(c, snap, plsUsd));
    } catch {
      /* fail soft — planning gas hint is optional */
    } finally {
      if (mountedRef.current && gasReqIdRef.current === reqId) {
        setGasBusy(false);
      }
    }
  }, [rpcUrl]);

  return {
    pullNotes,
    stampHint,
    lastPulledQuoteAt,
    gasBusy,
    gasPlsUsd,
    pullToast,
    pullFromDesk,
    pullGasPlanning,
  };
}
