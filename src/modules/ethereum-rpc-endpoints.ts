/** Ethereum mainnet (1) — desk claim / ETH→Pulse relay Confirm. */

/**
 * Ethereum HTTP pack for the Eth Network card.
 * Hosts merge into `RPC_ALLOW_HOSTS` via `rpc-endpoints.ts` (+ emit / vite proxy).
 * Keep `kind:"http"` proxy-safe; any future WSS rows stay display-only.
 */
export const DEFAULT_ETH_RPC_URL = "https://ethereum-rpc.publicnode.com";

export const ETH_RPC_ENDPOINTS: { url: string; kind: "http" | "ws" }[] = [
  { url: DEFAULT_ETH_RPC_URL, kind: "http" },
  { url: "https://eth.drpc.org", kind: "http" },
  { url: "https://rpc.ankr.com/eth", kind: "http" },
];

export const ETH_MAINNET_CHAIN_ID = 1;