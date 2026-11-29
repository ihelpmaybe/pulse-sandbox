/** Shelf tree taxonomy — used by registry + entry defs (no circular imports). */

/** Top-level shelf trees (collapsible). */
export type ShelfGroup = "exchanges" | "bridges" | "wallets" | "tools";

/** Nested fold under a top tree. */
export type ShelfSubgroup =
  | "cex"
  | "dex"
  | "bridge"
  | "fiat"
  | "instant"
  | "watch"
  | "wallet"
  | "fees"
  | "reference";

export const SHELF_GROUP_ORDER: ShelfGroup[] = [
  "exchanges",
  "bridges",
  "wallets",
  "tools",
];

export const SHELF_GROUP_LABELS: Record<ShelfGroup, string> = {
  exchanges: "Exchanges",
  bridges: "Bridges & ramps",
  wallets: "Wallets",
  tools: "Desk tools",
};

/** Subtree order per top group. */
export const SHELF_SUBGROUP_ORDER: Record<ShelfGroup, ShelfSubgroup[]> = {
  exchanges: ["cex", "dex"],
  /* Fiat/buy doors first — stop users grabbing OmniBridge before Coast/ProveX/CEX */
  bridges: ["fiat", "bridge", "instant"],
  wallets: ["watch", "wallet"],
  tools: ["fees", "reference"],
};

export const SHELF_SUBGROUP_LABELS: Record<ShelfSubgroup, string> = {
  cex: "Centralized",
  dex: "Decentralized",
  bridge: "Bridges",
  fiat: "Fiat & P2P",
  instant: "Instant swaps",
  watch: "Watchers",
  wallet: "Hardware & clear-sign",
  fees: "Fee corridor",
  reference: "Reference",
};
