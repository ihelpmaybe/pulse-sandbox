import type { RealityGrade } from "./reality";
import type { EcoStatus } from "./ecosystemCatalogTypes";
import type { Node } from "@xyflow/react";
import type { Abi, Address } from "viem";
import type { ShelfGroup, ShelfSubgroup } from "./shelf";

export type ModuleKind =
  | "example-door"
  | "network"
  | "network-eth"
  | "rpc"
  | "explorer"
  | "bridge"
  | "coins"
  | "hex"
  | "portfolio"
  | "perch"
  | "trade"
  | "pulsex-lp"
  | "liquid-loans"
  | "phiat"
  | "hedron"
  | "icosa"
  | "maximus"
  | "phux"
  | "phame"
  | "powercity"
  | "route-opt"
  | "fee-map"
  | "lite-rpc"
  | "onramp"
  | "entry-door"
  | "provex"
  | "liberty"
  | "coast"
  | "kraken"
  | "nft"
  | "trezor-suite"
  | "trezor-wallet"
  | "hw-peer"
  | "desk-reach"
  | "research"
  | "wallet-watch"
  | "trezor-hop"
  | "wallet-send"
  | "tx-history"
  | "eco-door"
  | "ecosystem-atlas"
  | "ecosystem-stats"
  | "tape"
  | "bubbles"
  | "grid-bot"
  | "hoodi-swap"
  | "test-market"
  | "revoke"
  | "blank";

export type ShelfModuleRow = {
  id: string;
  /** Author-declared revision of the module, independent of the manifest format. */
  moduleVersion?: string;
  protocol?: string;
  contracts?: readonly { chainId: number; address: Address; abi: Abi }[];
  killIf?: string;
  /** Subject-specific reason to consider another chain in roadmap planning. */
  multiChainRoadmapReason?: string;
  kind: ModuleKind;
  label: string;
  /** Locked on every desk — cannot remove from shelf as “optional”. */
  locked: boolean;
  canSign: boolean;
  notes: string;
  atlasStatus?: EcoStatus;
  /** Top-level group for the module, including locked and hidden rows. */
  group: ShelfGroup;
  /** Nested fold under `group`. */
  subgroup?: ShelfSubgroup;
  /** Other module ids pulled onto the map when this one is added. */
  requires?: string[];
  /** Hidden from Modules shelf — reachable somewhere else (History lives in ⋯). */
  shelfHide?: boolean;
  /** G1 — hidden from shelf while loopback research worker is down. */
  researchExtra?: boolean;
  make: (position: { x: number; y: number }) => Node;
};
/**
 * To add a third-party module, give its shelf row a unique id, the panel kind,
 * a label, a shelf group, locked and canSign flags, notes, and a make(position)
 * factory that creates its canvas node. The registry supplies the required
 * readonly reality grade by id so the shelf reflects the latest probe result.
 */
export type RegisteredShelfRow = ShelfModuleRow & {
  readonly communityReview?: "Unverified" | "Reviewed";
};
export type ModuleDef = RegisteredShelfRow & { readonly reality: RealityGrade };
