import { FEE_SCHEMA_VERSION, type FeeLeg } from "./types";

export type LibertyVenueId = "liberty";

export type LibertyFeePack = {
  schemaVersion: typeof FEE_SCHEMA_VERSION;
  venueId: LibertyVenueId;
  legs: FeeLeg[];
  packNote?: string;
};

function clonePack(pack: LibertyFeePack): LibertyFeePack {
  return {
    ...pack,
    legs: pack.legs.map((leg) => ({ ...leg })),
  };
}

export const DEFAULT_LIBERTY_FEE_PACK: LibertyFeePack = {
  schemaVersion: FEE_SCHEMA_VERSION,
  venueId: "liberty",
  packNote:
    "HexBonds 0.3% inbound + origin-chain gas · claim_grade: inferred (ramps-INDEX). Checkout wins.",
  legs: [
    {
      id: "liberty-service",
      label: "Liberty protocol fee (inbound)",
      kind: "pct",
      bps: 30,
      source: "manual",
      note: "~25k USDC/swap cap; privacy path = quote",
    },
    {
      id: "liberty-slippage",
      label: "Route slippage buffer",
      kind: "slippage",
      bps: 50,
      source: "manual",
    },
    {
      id: "liberty-origin-gas",
      label: "Origin-chain gas",
      kind: "gas",
      source: "manual",
      note: "L1/L2 send — not modeled in bps",
    },
  ],
};

export function defaultLibertyFeePack(): LibertyFeePack {
  return clonePack(DEFAULT_LIBERTY_FEE_PACK);
}

export function resolveLibertyFeePack(
  active?: LibertyFeePack | null,
): LibertyFeePack {
  if (active?.venueId === "liberty" && active.legs.length > 0) {
    return clonePack(active);
  }
  return defaultLibertyFeePack();
}

export function patchLibertyFeePack(
  pack: LibertyFeePack,
  legId: string,
  patch: Partial<
    Pick<FeeLeg, "bps" | "note" | "flatWei" | "flatUsd" | "label" | "source">
  >,
): LibertyFeePack {
  return {
    ...pack,
    legs: pack.legs.map((leg) =>
      leg.id === legId ? { ...leg, ...patch } : leg,
    ),
  };
}