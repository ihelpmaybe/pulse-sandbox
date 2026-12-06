/** Shelf tree taxonomy — sorted by what the module *does* (job), not by brand. */

/** Top-level shelf trees (collapsible) — money-path order. */
export type ShelfGroup =
  | "network"
  | "buy"
  | "bridge"
  | "trade"
  | "wallet"
  | "earn"
  | "plan";

/** Nested fold under a top tree. */
export type ShelfSubgroup =
  | "chain"
  | "rpc"
  | "fiat"
  | "p2p"
  | "cex"
  | "swap"
  | "bridge"
  | "dex"
  | "agg"
  | "lp"
  | "perp"
  | "device"
  | "move"
  | "soft"
  | "other"
  | "watch"
  | "stake"
  | "lend"
  | "lst"
  | "yield"
  | "bag"
  | "safety"
  | "hextools"
  | "names"
  | "scan"
  | "fees"
  | "reference";

export const SHELF_GROUP_ORDER: ShelfGroup[] = [
  "network",
  "buy",
  "bridge",
  "trade",
  "wallet",
  "earn",
  "plan",
];

export const SHELF_GROUP_LABELS: Record<ShelfGroup, string> = {
  network: "1 · Network",
  buy: "2 · Buy / Sell",
  bridge: "3 · Bridge",
  trade: "4 · Trade",
  wallet: "5 · Wallet",
  earn: "6 · Earn",
  plan: "7 · Plan",
};

/** Subtree order per top group. */
export const SHELF_SUBGROUP_ORDER: Record<ShelfGroup, ShelfSubgroup[]> = {
  network: ["chain", "rpc"],
  buy: ["fiat", "p2p", "cex", "swap"],
  bridge: ["bridge"],
  trade: ["dex", "agg", "lp", "perp"],
  wallet: ["device", "move", "soft", "other", "watch"],
  earn: ["stake", "lend", "lst", "yield"],
  plan: ["bag", "safety", "hextools", "names", "scan", "fees", "reference"],
};

export const SHELF_SUBGROUP_LABELS: Record<ShelfSubgroup, string> = {
  chain: "Chains",
  rpc: "RPC",
  fiat: "Bank & card",
  p2p: "Peer-to-peer (P2P)",
  cex: "CEX on/off",
  swap: "Instant in/out",
  bridge: "Chain bridges",
  dex: "DEX swaps",
  agg: "Aggregators",
  lp: "LP / pools",
  perp: "Perps",
  device: "Trezor path",
  move: "Send / receive",
  soft: "Soft wallets",
  other: "Other hardware",
  watch: "Watchers",
  stake: "Stake / HEX",
  lend: "Lend & borrow",
  lst: "Liquid stake",
  yield: "Yield",
  bag: "Bag & stats",
  safety: "Safety",
  hextools: "HEX tools",
  names: "Names & NFT",
  scan: "Explorers",
  fees: "Fee corridor",
  reference: "Lookups",
};
