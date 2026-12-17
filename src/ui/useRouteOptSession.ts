/**
 * Route Opt — desk pull A/B + rank session state and handlers.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Node } from "@xyflow/react";
import type { Corridor, CorridorComputeResult } from "../fees/types";
import {
  pullDeskCorridorA,
  pullDeskCorridorB,
  rankCorridors,
} from "../modules/route-opt";
import { parseAmount } from "../chain/pulsex";

const ROUTE_OPT_ALT_VENUE_KEY = "pulse-sandbox-route-opt-alt-venue";
const ROUTE_OPT_AMOUNT_DECIMALS = 18;

export type RouteOptRankState = {
  amountIn: bigint;
  a: CorridorComputeResult;
  b: CorridorComputeResult;
  winnerId: string;
  usedLiveStamp: boolean;
};

export function parseRouteOptWei(raw: string): bigint | null {
  const t = raw.trim();
  if (!/^\d+$/.test(t)) return null;
  try {
    return BigInt(t);
  } catch {
    return null;
  }
}

export function useRouteOptSession(args: {
  getNodes: () => Node[];
  corridorBCanPull: boolean;
  needsExplicitAlt: boolean;
  amountMode: "wei" | "human";
  amountWei: string;
  amountDisplay: string;
}) {
  const {
    getNodes,
    corridorBCanPull,
    needsExplicitAlt,
    amountMode,
    amountWei,
    amountDisplay,
  } = args;

  const [deskHopsA, setDeskHopsA] = useState<ReturnType<
    typeof pullDeskCorridorA
  > | null>(null);
  const [deskHopsB, setDeskHopsB] = useState<ReturnType<
    typeof pullDeskCorridorB
  > | null>(null);
  const [rank, setRank] = useState<RouteOptRankState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [altVenueId, setAltVenueId] = useState<"pulsex" | "piteas" | "9mm" | "">(
    () => {
      try {
        const v = sessionStorage.getItem(ROUTE_OPT_ALT_VENUE_KEY);
        if (v === "pulsex" || v === "piteas" || v === "9mm") return v;
      } catch {
        /* ignore */
      }
      return "";
    },
  );

  useEffect(() => {
    try {
      if (altVenueId) {
        sessionStorage.setItem(ROUTE_OPT_ALT_VENUE_KEY, altVenueId);
      } else {
        sessionStorage.removeItem(ROUTE_OPT_ALT_VENUE_KEY);
      }
    } catch {
      /* ignore */
    }
  }, [altVenueId]);

  const pullAFromDesk = useCallback(() => {
    const pulled = pullDeskCorridorA(getNodes());
    setDeskHopsA(pulled);
    setRank(null);
    setError(
      pulled.pulled.found
        ? null
        : "No desk hops — add entry, bridge, and DEX nodes first",
    );
  }, [getNodes]);

  const clearDeskA = useCallback(() => {
    setDeskHopsA(null);
    setRank(null);
  }, []);

  const pullBFromDesk = useCallback(() => {
    if (!corridorBCanPull) {
      setError("Corridor B needs two DEX nodes (e.g. PulseX + Piteas)");
      return;
    }
    if (needsExplicitAlt && !altVenueId) {
      setError("Pick alt DEX venue for Pull B (3 DEX on desk)");
      return;
    }
    const pulled = pullDeskCorridorB(
      getNodes(),
      altVenueId ? { dexVenueId: altVenueId } : undefined,
    );
    setDeskHopsB(pulled);
    setRank(null);
    setError(pulled.pulled.found ? null : "No desk hops for corridor B");
  }, [altVenueId, corridorBCanPull, getNodes, needsExplicitAlt]);

  const clearDeskB = useCallback(() => {
    setDeskHopsB(null);
    setRank(null);
  }, []);

  const runRank = useCallback(
    (corridorA: Corridor, corridorB: Corridor) => {
      setError(null);
      const amountIn =
        amountMode === "wei"
          ? parseRouteOptWei(amountWei)
          : parseAmount(amountDisplay.trim(), ROUTE_OPT_AMOUNT_DECIMALS);
      if (amountIn === null || amountIn <= 0n) {
        setError(
          amountMode === "wei"
            ? "amount must be a positive integer (wei / base units)"
            : "amount must be a positive number",
        );
        setRank(null);
        return;
      }
      const ranked = rankCorridors([corridorA, corridorB], amountIn);
      if ("error" in ranked) {
        setError(ranked.error);
        setRank(null);
        return;
      }
      setRank({
        amountIn,
        a: ranked.results[0].out,
        b: ranked.results[1].out,
        winnerId: ranked.winnerId,
        usedLiveStamp: ranked.usedLiveStamp,
      });
    },
    [amountDisplay, amountMode, amountWei],
  );

  const deskLiveHint = useMemo(() => {
    if (!deskHopsA?.pulled.pullMeta?.length) return null;
    const live = deskHopsA.pulled.pullMeta.filter((m) => m.kind === "live").length;
    const mixed = deskHopsA.pulled.pullMeta.filter(
      (m) => m.kind === "mixed",
    ).length;
    const pack = deskHopsA.pulled.pullMeta.filter((m) => m.kind === "pack").length;
    if (live === 0 && mixed === 0) {
      return pack > 0 ? `pack only · ${pack} hop(s) missing stamp` : "missing stamps";
    }
    return `${live} live · ${mixed} mixed${pack > 0 ? ` · ${pack} missing` : ""}`;
  }, [deskHopsA?.pulled.pullMeta]);

  return {
    deskHopsA,
    deskHopsB,
    rank,
    setRank,
    error,
    setError,
    altVenueId,
    setAltVenueId,
    pullAFromDesk,
    clearDeskA,
    pullBFromDesk,
    clearDeskB,
    runRank,
    deskLiveHint,
  };
}
