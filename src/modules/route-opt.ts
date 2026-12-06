/** Lane F6 — corridor ranker (fee packs + desk live stamps). */

import type { Node } from '@xyflow/react';
import {
  compareCorridors,
  computeCorridor,
} from '../fees/compute';
import { corridorFromDeskPull } from '../fees/fromDesk';
import type { Corridor, FeeHop, FeeHopRole } from '../fees/types';
import { FEE_SCHEMA_VERSION } from '../fees/types';

export const ROUTE_OPT_MODULE = {
  id: 'route-opt-main',
  type: 'route-opt' as const,
  label: 'Route optimizer',
  notes:
    'Advisory ranking requires a matching desk quote stamp for every hop.',
} as const;

export type HopDraft = {
  hopId: string;
  label: string;
  role: FeeHopRole;
  bps: number;
};

export type CorridorDraft = {
  id: string;
  label: string;
  hops: HopDraft[];
};

export function corridorFromDraft(draft: CorridorDraft): Corridor {
  return {
    id: draft.id,
    label: draft.label,
    schemaVersion: FEE_SCHEMA_VERSION,
    hops: draft.hops.map((h) => ({
      id: h.hopId,
      label: h.label,
      role: h.role,
      legs: [
        {
          id: `${h.hopId}-pct`,
          label: 'Fee (bps)',
          kind: 'pct',
          bps: h.bps,
          source: 'manual',
        },
      ],
    })),
  };
}

/** Full hops from Fee Map desk pull (live stamps preserved). */
export function corridorFromHops(
  hops: FeeHop[],
  id: string,
  label: string,
  extra?: Pick<Corridor, 'amountInDecimals' | 'planningPriceUsd'>,
): Corridor {
  return {
    id,
    label,
    schemaVersion: FEE_SCHEMA_VERSION,
    hops: hops.map((h) => ({
      ...h,
      legs: h.legs.map((leg) => ({ ...leg })),
      liveStamp: h.liveStamp ? { ...h.liveStamp } : h.liveStamp,
    })),
    ...extra,
  };
}

export type RankCorridorsResult = {
  amountIn: bigint;
  results: Array<{
    corridor: Corridor;
    out: ReturnType<typeof computeCorridor>;
    totalFees: bigint;
  }>;
  winnerId: string;
  usedLiveStamp: boolean;
};

export function rankCorridors(
  corridors: Corridor[],
  amountInBase: bigint,
): RankCorridorsResult | { error: string } {
  if (corridors.length < 2) {
    return { error: 'need at least two corridors' };
  }
  if (amountInBase <= 0n) {
    return { error: 'amount must be positive' };
  }
  const results: RankCorridorsResult['results'] = [];
  for (const corridor of corridors) {
    if (!corridor.hops.length) return { error: `${corridor.label} needs a stamped hop` };
    let expectedIn = amountInBase;
    for (const hop of corridor.hops) {
      const stamp = hop.liveStamp;
      if (!stamp || !/^\d+$/.test(stamp.amountInWei) || !/^\d+$/.test(stamp.amountOutWei)
        || BigInt(stamp.amountInWei) !== expectedIn) {
        return { error: `${corridor.label} · ${hop.label} needs a quote stamp for ${expectedIn} base units` };
      }
      expectedIn = BigInt(stamp.amountOutWei);
    }
    const out = computeCorridor(corridor, amountInBase);
    results.push({ corridor, out, totalFees: out.totalCostBaseApprox });
  }
  let winnerId = corridors[0].id;
  let bestOut = results[0].out.amountOutApprox;
  let bestFees = results[0].totalFees;
  for (let i = 1; i < results.length; i++) {
    const r = results[i];
    if (r.out.amountOutApprox > bestOut) {
      bestOut = r.out.amountOutApprox;
      bestFees = r.totalFees;
      winnerId = r.corridor.id;
    } else if (r.out.amountOutApprox === bestOut && r.totalFees < bestFees) {
      bestFees = r.totalFees;
      winnerId = r.corridor.id;
    }
  }
  return { amountIn: amountInBase, results, winnerId, usedLiveStamp: true };
}

export function pullDeskCorridorA(nodes: Node[]) {
  return corridorFromDeskPull(nodes, 'corridor-desk-a', 'Desk · pulled A');
}

/** Corridor B — same entry/bridge path, alternate DEX (or explicit venue). */
export function pullDeskCorridorB(
  nodes: Node[],
  opts?: { dexVenueId?: 'pulsex' | 'piteas' | '9mm' },
) {
  return corridorFromDeskPull(nodes, 'corridor-desk-b', 'Desk · pulled B', {
    dexPreference: 'alternate',
    dexVenueId: opts?.dexVenueId,
  });
}

export {
  canPullCorridorB,
  listDeskDexVenues,
  libertyRubicDeskCompare,
  nineMmPulsexDeskCompare,
  type DeskDexVenue,
  type LibertyRubicCompare,
  type NineMmPulsexCompare,
} from '../fees/deskQuoteScan';

export { compareCorridors, computeCorridor };

/** Demo A — lower DEX bps → should win vs Piteas at same notional. */
export const DEMO_CORRIDOR_PULSEX: CorridorDraft = {
  id: 'cex-bridge-pulsex',
  label: 'CEX→Bridge→PulseX',
  hops: [
    { hopId: 'hop-cex', label: 'CEX withdraw', role: 'onramp', bps: 10 },
    { hopId: 'hop-bridge', label: 'Bridge in', role: 'bridge', bps: 12 },
    { hopId: 'hop-pulsex', label: 'PulseX swap', role: 'dex', bps: 30 },
  ],
};

/** Demo B — higher aggregator leg → loses offline rank. */
export const DEMO_CORRIDOR_PITEAS: CorridorDraft = {
  id: 'cex-bridge-piteas',
  label: 'CEX→Bridge→Piteas',
  hops: [
    { hopId: 'hop-cex', label: 'CEX withdraw', role: 'onramp', bps: 10 },
    { hopId: 'hop-bridge', label: 'Bridge in', role: 'bridge', bps: 12 },
    { hopId: 'hop-piteas', label: 'Piteas route', role: 'dex', bps: 55 },
  ],
};

export const DEFAULT_AMOUNT_IN_BASE = 1_000_000_000_000_000_000n; // 1e18
