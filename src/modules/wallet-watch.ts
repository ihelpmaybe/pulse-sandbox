/** Wallet Watcher — live RPC + Blockscout reads for desk (or override) address. */

export const WALLET_WATCH_MODULE = {
  id: "wallet-watch",
  type: "wallet-watch" as const,
  label: "Wallet Watcher",
  law: "bag read · send/approve clear-sign · RPC + scan",
} as const;

/** Poll interval for in-module refresh — be nice to RPC + scan. */
export const WALLET_WATCH_POLL_MS = 90_000;

export { useVisibleInterval, useDocumentVisible } from "../lib/useVisiblePoll";

export type WalletWatchPriceSource = "auto" | "9mm" | "dex";

export type WalletWatchNodeData = {
  label: string;
  law: string;
  /** Empty = follow desk strip address. */
  overrideAddress: string;
  /** Attached portfolio face id (`PORTFOLIO_VENUES`). */
  portfolioVenueId: string;
  /** USD enrich: 9mm pools, Dex only, or auto (9mm then Dex gap-fill). */
  priceEnrichSource?: WalletWatchPriceSource;
  /** Poll refreshes balances/scan; USD quotes only on manual Refresh when true. */
  pricesOnRefreshOnly?: boolean;
  /** Hide zero-balance coin rows on the face. */
  hideZeroBalances?: boolean;
};
