import type { Node } from "@xyflow/react";
import type { ShelfGroup, ShelfSubgroup } from "./shelf";

export type ModuleKind =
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

export type ModuleDef = {
  id: string;
  kind: ModuleKind;
  label: string;
  /** Locked on every desk — cannot remove from shelf as “optional”. */
  locked: boolean;
  canSign: boolean;
  notes: string;
  /** Shelf top tree (optional modules only). */
  group?: ShelfGroup;
  /** Nested fold under `group`. */
  subgroup?: ShelfSubgroup;
  /** Other module ids pulled onto the map when this one is added. */
  requires?: string[];
  /** Hidden from Modules shelf — reachable somewhere else (History lives in ⋯). */
  shelfHide?: boolean;
  make: (position: { x: number; y: number }) => Node;
};