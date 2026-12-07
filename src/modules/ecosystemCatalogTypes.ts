/**
 * Pulse ecosystem catalog — shared types and group labels.
 */
export type EcoStatus = "confirmed" | "reported" | "unverified" | "dead";

/** Every catalog row must use one of these — smoke-ecosystem-catalog-statuses. */
export const ECO_STATUSES: readonly EcoStatus[] = [
  "confirmed",
  "reported",
  "unverified",
  "dead",
] as const;
export type EcoGroup =
  | "fiat"
  | "cex"
  | "bridge"
  | "swap"
  | "dex"
  | "p2p"
  | "tool"
  | "wallet"
  | "dead";
export type EcoInApp = "deep" | "quote" | "door" | "link";
export type EcoWired = "deep" | "entry" | "atlas" | "none";

export type EcosystemItem = {
  id: string;
  label: string;
  group: EcoGroup;
  aggregator?: boolean;
  url: string;
  feeNote: string;
  spreadBps?: number;
  fixedUsd?: number;
  withdrawalUsd?: number;
  status: EcoStatus;
  inApp: EcoInApp;
  wired: EcoWired;
  /** Registry / entry module id when droppable as capital door or deep module. */
  moduleId?: string;
  chainsIn?: string[];
  killIf?: string;
  /** Average-user capital path — Suggest may Apply. */
  capital?: boolean;
};

export const ECO_GROUP_LABELS: Record<EcoGroup, string> = {
  fiat: "Fiat",
  cex: "CEX",
  bridge: "Bridges",
  swap: "Cross-chain swaps",
  dex: "DEX",
  p2p: "P2P",
  tool: "Tools",
  wallet: "Wallets",
  dead: "Dead / avoid",
};
