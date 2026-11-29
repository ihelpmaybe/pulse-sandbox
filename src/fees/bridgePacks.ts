import { FEE_SCHEMA_VERSION, type FeeLeg } from "./types";
import type { BridgeVenue } from "../modules/bridge";

/** Manual fee legs for one bridge venue (no live oracle). */
export type BridgeFeePack = {
  schemaVersion: typeof FEE_SCHEMA_VERSION;
  venueId: BridgeVenue["id"];
  legs: FeeLeg[];
  /** Venue-level note shown above legs */
  packNote?: string;
  /** claim_grade for modeled legs — checkout / on-chain may differ */
  claimGrade?: "inferred" | "verified" | "guessed";
};

export type BridgeFeePackMap = Partial<
  Record<BridgeVenue["id"], BridgeFeePack>
>;

/** Official Pulse Bridge corridor direction (OmniBridge). */
export type OfficialBridgeDirection = "eth-to-pulse" | "pulse-to-eth";

export const OFFICIAL_BRIDGE_DIRECTION_LABELS: Record<
  OfficialBridgeDirection,
  string
> = {
  "eth-to-pulse": "ETH → Pulse (inbound)",
  "pulse-to-eth": "Pulse → ETH (outbound)",
};

function clonePack(pack: BridgeFeePack): BridgeFeePack {
  return {
    ...pack,
    legs: pack.legs.map((leg) => ({ ...leg })),
  };
}

const OFFICIAL_INBOUND: BridgeFeePack = {
  schemaVersion: FEE_SCHEMA_VERSION,
  venueId: "official",
  claimGrade: "inferred",
  packNote:
    "Average walk: Coinbase withdraws ETH → lock on Ethereum → mint on Pulse → PulseX swaps bridged WETH/stables for PLS. 0% inbound protocol · gas both sides.",
  legs: [
    {
      id: "official-in-protocol",
      label: "OmniBridge protocol (inbound)",
      kind: "pct",
      bps: 0,
      source: "manual",
      note: "0% FOREIGN_TO_HOME · inferred — re-read fee manager before size",
    },
    {
      id: "official-in-eth-gas",
      label: "Ethereum gas",
      kind: "gas",
      source: "manual",
      note: "Approve (ERC-20) + bridge lock on Ethereum",
    },
    {
      id: "official-in-pls-gas",
      label: "PulseChain gas",
      kind: "gas",
      source: "manual",
      note: "Receive mint (~65 ETH confs) · budget PLS for first on-Pulse txs",
    },
  ],
};

const OFFICIAL_OUTBOUND: BridgeFeePack = {
  schemaVersion: FEE_SCHEMA_VERSION,
  venueId: "official",
  claimGrade: "inferred",
  packNote:
    "ramps-INDEX · Pulse→ETH: 0.30% on Pulse + gas on Pulse burn and Ethereum claim.",
  legs: [
    {
      id: "official-out-protocol",
      label: "OmniBridge protocol (outbound)",
      kind: "pct",
      bps: 30,
      source: "manual",
      note: "0.30% HOME_TO_FOREIGN · inferred — fee manager owner can mutate",
    },
    {
      id: "official-out-pls-gas",
      label: "PulseChain gas",
      kind: "gas",
      source: "manual",
      note: "Burn / lock on PulseChain",
    },
    {
      id: "official-out-eth-gas",
      label: "Ethereum gas",
      kind: "gas",
      source: "manual",
      note: "Claim tx on Ethereum after bridge validation",
    },
  ],
};

export const OFFICIAL_BRIDGE_FEE_PACKS: Record<
  OfficialBridgeDirection,
  BridgeFeePack
> = {
  "eth-to-pulse": OFFICIAL_INBOUND,
  "pulse-to-eth": OFFICIAL_OUTBOUND,
};

export const DEFAULT_BRIDGE_FEE_PACKS: Record<
  BridgeVenue["id"],
  BridgeFeePack
> = {
  official: OFFICIAL_INBOUND,
};

export function defaultOfficialBridgeFeePack(
  direction: OfficialBridgeDirection = "eth-to-pulse",
): BridgeFeePack {
  return clonePack(OFFICIAL_BRIDGE_FEE_PACKS[direction]);
}

export function defaultBridgeFeePack(
  venueId: BridgeVenue["id"],
): BridgeFeePack {
  return clonePack(DEFAULT_BRIDGE_FEE_PACKS[venueId]);
}

export type OfficialBridgeFeePackMap = Partial<
  Record<OfficialBridgeDirection, BridgeFeePack>
>;

export function resolveOfficialBridgeFeePack(
  direction: OfficialBridgeDirection,
  feePacks?: OfficialBridgeFeePackMap | null,
  active?: BridgeFeePack | null,
): BridgeFeePack {
  const saved = feePacks?.[direction];
  if (saved?.venueId === "official" && saved.legs.length > 0) {
    return clonePack(saved);
  }
  if (active?.venueId === "official" && active.legs.length > 0) {
    return clonePack(active);
  }
  return defaultOfficialBridgeFeePack(direction);
}

export function resolveBridgeFeePack(
  venueId: BridgeVenue["id"],
  feePacks?: BridgeFeePackMap | null,
  active?: BridgeFeePack | null,
): BridgeFeePack {
  const saved = feePacks?.[venueId];
  if (saved?.venueId === venueId && saved.legs.length > 0) {
    return clonePack(saved);
  }
  if (active?.venueId === venueId && active.legs.length > 0) {
    return clonePack(active);
  }
  return defaultBridgeFeePack(venueId);
}

export function patchBridgeFeePack(
  pack: BridgeFeePack,
  legId: string,
  patch: Partial<
    Pick<FeeLeg, "bps" | "note" | "flatWei" | "flatUsd" | "label" | "source">
  >,
): BridgeFeePack {
  return {
    ...pack,
    legs: pack.legs.map((leg) =>
      leg.id === legId ? { ...leg, ...patch } : leg,
    ),
  };
}

export function resetOfficialBridgeFeePack(
  direction: OfficialBridgeDirection,
): BridgeFeePack {
  return defaultOfficialBridgeFeePack(direction);
}