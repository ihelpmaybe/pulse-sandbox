/**
 * ProveX — P2P fiat ↔ Pulse USDC · deep-link door (no embed).
 * Entry doors = payment rails on this module (Zelle/Venmo/…); Peer ≠ ProveX.
 */
import type { FeeHop, FeeLeg } from "../fees/types";
import {
  DEFAULT_PROVEX_FEE_PACK,
  defaultProveXFeePack,
  resolveProveXFeePack,
  type ProveXFeePack,
} from "../fees/provexPack";
import {
  type ProveXRailId,
  provexRailById,
} from "./provexRails";

export type { ProveXFeePack } from "../fees/provexPack";
export {
  DEFAULT_PROVEX_FEE_PACK,
  defaultProveXFeePack,
  patchProveXFeePack,
  resolveProveXFeePack,
} from "../fees/provexPack";
export {
  PROVEX_RAILS,
  type ProveXRail,
  type ProveXRailId,
  provexRailById,
} from "./provexRails";

export const PROVEX_ORIGIN = "https://provex.com";
export const PROVEX_FEE_DOCS = "https://docs.provex.com/users/fees";
/** Canonical Pulse USDC (eUSDC) — never fork pUSDC. */
export const PROVEX_PULSE_USDC = "0x15D385C2cDCE57618cE82520665b1B429f71c926";
/** Pre-click checklist — gas + USDC (Pulse) for first order. */
export const PROVEX_PRECLICK =
  "Need PLS for gas ×2 · Pulse USDC 0x15D3… before first order · Peer ≠ ProveX";

export const PROVEX_MODULE = {
  id: "bridge-provex",
  type: "provex" as const,
  label: "ProveX",
  law: "P2P rails → Pulse USDC · 2% protocol · deep-link · not token bridge · ≠ Peer",
} as const;

export type ProveXLastOnChainFee = {
  protocolBps: number;
  protocolPctLabel: string;
  at: number;
};

export type ProveXNodeData = {
  label: string;
  law: string;
  origin: string;
  /** Active fee pack (manual; persisted on node) */
  feePack: ProveXFeePack;
  /** Selected payment-app entry door (rail). */
  activeRailId?: ProveXRailId | null;
  lastOnChainFee?: ProveXLastOnChainFee | null;
};

export function defaultProveXNodeData(): ProveXNodeData {
  return {
    label: PROVEX_MODULE.label,
    law: PROVEX_MODULE.law,
    origin: PROVEX_ORIGIN,
    feePack: defaultProveXFeePack(),
    activeRailId: null,
  };
}

/** Fee Map adapter — P2P on-ramp hop (rails share 2% protocol). */
export function provexFeeHopFromData(data: ProveXNodeData): FeeHop {
  const pack = resolveProveXFeePack(data.feePack);
  const rail = provexRailById(data.activeRailId);
  const label = rail
    ? `${PROVEX_MODULE.label} · ${rail.label}`
    : PROVEX_MODULE.label;
  return {
    id: "hop-provex",
    label,
    role: "onramp",
    legs: pack.legs.map((leg: FeeLeg) => ({ ...leg })),
  };
}

export function cloneProveXFeePack(pack: ProveXFeePack): ProveXFeePack {
  return {
    ...pack,
    legs: pack.legs.map((leg) => ({ ...leg })),
  };
}

export function resetProveXFeePack(): ProveXFeePack {
  return cloneProveXFeePack(DEFAULT_PROVEX_FEE_PACK);
}