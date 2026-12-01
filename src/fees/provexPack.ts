import { FEE_SCHEMA_VERSION, type FeeLeg } from "./types";

export type ProveXVenueId = "provex";

/** Manual fee legs for ProveX corridor (no live oracle). */
export type ProveXFeePack = {
  schemaVersion: typeof FEE_SCHEMA_VERSION;
  venueId: ProveXVenueId;
  legs: FeeLeg[];
  packNote?: string;
};

function clonePack(pack: ProveXFeePack): ProveXFeePack {
  return {
    ...pack,
    legs: pack.legs.map((leg) => ({ ...leg })),
  };
}

export const DEFAULT_PROVEX_FEE_PACK: ProveXFeePack = {
  schemaVersion: FEE_SCHEMA_VERSION,
  venueId: "provex",
  packNote:
    "story · documented buyer protocol 2% (200 bps) + PLS gas ×2 — live eth_call replaces this when it returns.",
  legs: [
    {
      id: "provex-service",
      label: "Protocol buyer fee",
      kind: "pct",
      bps: 200,
      source: "manual",
      note: "story · 2% on USDC to buyer · docs/orchestrator — live read replaces",
    },
    {
      id: "provex-pls-gas",
      label: "PulseChain gas (buyer)",
      kind: "gas",
      source: "manual",
      note: "inferred · PLS gas ×2 — Reserve + Complete (ramps-INDEX)",
    },
  ],
};

export function defaultProveXFeePack(): ProveXFeePack {
  return clonePack(DEFAULT_PROVEX_FEE_PACK);
}

export function resolveProveXFeePack(
  active?: ProveXFeePack | null,
): ProveXFeePack {
  if (active?.venueId === "provex" && active.legs.length > 0) {
    return clonePack(active);
  }
  return defaultProveXFeePack();
}

export function patchProveXFeePack(
  pack: ProveXFeePack,
  legId: string,
  patch: Partial<
    Pick<FeeLeg, "bps" | "note" | "flatWei" | "flatUsd" | "label" | "source">
  >,
): ProveXFeePack {
  return {
    ...pack,
    legs: pack.legs.map((leg) =>
      leg.id === legId ? { ...leg, ...patch } : leg,
    ),
  };
}