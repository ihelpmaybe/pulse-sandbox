import type { Address, Hex } from "viem";

export const PHUX_VAULT =
  "0x7F51AC3df6A034273FB09BB29e383FCF655e473c" as const satisfies Address;

/** ETH sentinel in Balancer Vault (IAsset). */
export const PHUX_ETH_SENTINEL =
  "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE" as const satisfies Address;

/** Balancer V2 routeFinder on Pulse (lunagray liquidity config · ABI-FIRST). */
export const PHUX_ROUTE_FINDER =
  "0x3c999974ae1bfb72b6b333cde0d369efa8e99381" as const satisfies Address;

/** poolsByToken(bridged USDC, 0) via routeFinder · eth_call 2026-11-28. */
export const PHUX_EXAMPLE_POOL_ID =
  "0xf96d60e9444f19fe5126888bd53bde80e58c2851000000000000000000000001" as const satisfies Hex;

/** Recent vault joinPool on scan · Blockscout internal tx 2026-11-28. */
export const PHUX_SAMPLE_JOIN_TX =
  "0xc6914600bf969dd490c74af4de6c72ff7605da1420b337e4eb1ad8c22910c820" as const satisfies Hex;