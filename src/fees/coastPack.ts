import { FEE_SCHEMA_VERSION, type FeeLeg } from "./types";

export type CoastVenueId = "coast";

export type CoastFeePack = {
  schemaVersion: typeof FEE_SCHEMA_VERSION;
  venueId: CoastVenueId;
  legs: FeeLeg[];
  packNote?: string;
};

function clonePack(pack: CoastFeePack): CoastFeePack {
  return {
    ...pack,
    legs: pack.legs.map((leg) => ({ ...leg })),
  };
}

export const DEFAULT_COAST_FEE_PACK: CoastFeePack = {
  schemaVersion: FEE_SCHEMA_VERSION,
  venueId: "coast",
  packNote:
    "~1% Buy base tier; OGB $5k/day · claim_grade: inferred (ramps-INDEX). Some US states blocked.",
  legs: [
    {
      id: "coast-buy",
      label: "0xCoast Buy fee",
      kind: "pct",
      bps: 100,
      source: "manual",
      note: "Buy delivers gas on Pulse; WAIT lock may lower tier",
    },
    {
      id: "coast-pls-buffer",
      label: "Post-buy PLS buffer",
      kind: "gas",
      source: "manual",
      note: "Later txs still need PLS for gas",
    },
  ],
};

export function defaultCoastFeePack(): CoastFeePack {
  return clonePack(DEFAULT_COAST_FEE_PACK);
}

export function resolveCoastFeePack(
  active?: CoastFeePack | null,
): CoastFeePack {
  if (active?.venueId === "coast" && active.legs.length > 0) {
    return clonePack(active);
  }
  return defaultCoastFeePack();
}

export function patchCoastFeePack(
  pack: CoastFeePack,
  legId: string,
  patch: Partial<Pick<FeeLeg, "bps" | "note" | "flatWei" | "flatUsd" | "label">>,
): CoastFeePack {
  return {
    ...pack,
    legs: pack.legs.map((leg) =>
      leg.id === legId ? { ...leg, ...patch } : leg,
    ),
  };
}