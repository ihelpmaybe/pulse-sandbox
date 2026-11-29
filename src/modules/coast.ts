/**
 * 0xCoast — fiat on-ramp door · deep-link only (no embed).
 */
import { type FeeHop, type FeeLeg } from "../fees/types";
import {
  DEFAULT_COAST_FEE_PACK,
  resolveCoastFeePack,
  type CoastFeePack,
} from "../fees/coastPack";

export type { CoastFeePack } from "../fees/coastPack";
export {
  DEFAULT_COAST_FEE_PACK,
  defaultCoastFeePack,
  resolveCoastFeePack,
} from "../fees/coastPack";
export { patchCoastFeePack } from "../fees/coastPack";

export const COAST_ORIGIN = "https://app.0xcoast.com";

export const COAST_MODULE = {
  id: "entry-0xcoast",
  type: "coast" as const,
  label: "0xCoast",
  law: "Pulse-native on-ramp · US bank · deep-link · manual fee pack · no ETH hop",
} as const;

export type CoastNodeData = {
  label: string;
  law: string;
  origin: string;
  feePack: CoastFeePack;
};

export function defaultCoastNodeData(): CoastNodeData {
  return {
    label: COAST_MODULE.label,
    law: COAST_MODULE.law,
    origin: COAST_ORIGIN,
    feePack: DEFAULT_COAST_FEE_PACK,
  };
}

export function coastFeeHopFromData(data: CoastNodeData): FeeHop {
  const pack = resolveCoastFeePack(data.feePack);
  return {
    id: "hop-coast",
    label: COAST_MODULE.label,
    role: "onramp",
    legs: pack.legs.map((leg: FeeLeg) => ({ ...leg })),
  };
}

export function resetCoastFeePack(): CoastFeePack {
  return {
    ...DEFAULT_COAST_FEE_PACK,
    legs: DEFAULT_COAST_FEE_PACK.legs.map((leg) => ({ ...leg })),
  };
}