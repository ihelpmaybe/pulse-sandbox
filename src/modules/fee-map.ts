/** Fee Map — manual fee corridor model (pure compute; no RPC). */

import { FEE_SCHEMA_VERSION, type Corridor, type FeeHop, type FeeLeg, type FeeHopRole } from "../fees/types";

export const FEE_MAP_MODULE = {
  id: "fee-map-main",
  type: "fee-map" as const,
  label: "Fee Map",
  law: "Corridor hops · pct (bps) or flat legs · computeCorridor",
} as const;

export function newHopId(): string {
  return `hop-${crypto.randomUUID().slice(0, 8)}`;
}

export function newLegId(): string {
  return `leg-${crypto.randomUUID().slice(0, 8)}`;
}

export function makeEmptyLeg(kind: "pct" | "flat" = "pct"): FeeLeg {
  return {
    id: newLegId(),
    label: kind === "pct" ? "fee" : "flat",
    kind,
    bps: kind === "pct" ? 30 : undefined,
    flatWei: kind === "flat" ? "0" : undefined,
    source: "manual",
  };
}

export function seedHop(
  id: string,
  label: string,
  role: FeeHopRole,
  legs: FeeLeg[] = [],
): FeeHop {
  return { id, label, role, legs };
}

export function defaultCorridor(): Corridor {
  return {
    id: "corridor-main",
    label: "Corridor",
    schemaVersion: FEE_SCHEMA_VERSION,
    amountInHuman: "1000",
    amountInDecimals: 18,
    /** Stable / USD-notional planning default — converts on-ramp flatUsd. */
    planningPriceUsd: 1,
    hops: [
      seedHop("hop-onramp", "On-ramp", "onramp"),
      seedHop("hop-bridge", "Bridge", "bridge"),
      seedHop("hop-dex", "DEX", "dex"),
    ],
  };
}

export type FeeMapNodeDataShape = {
  label: string;
  law: string;
  corridor: Corridor;
};

export function defaultFeeMapNodeData(): FeeMapNodeDataShape {
  return {
    label: FEE_MAP_MODULE.label,
    law: FEE_MAP_MODULE.law,
    corridor: defaultCorridor(),
  };
}