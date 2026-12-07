/** PHUX Balancer Vault — guided join + raw swap/exit. */

import { PHUX_ROUTE_FINDER, PHUX_VAULT } from "../chain/phuxAddresses";
import { routeFinderAbi, vaultExitAbi, vaultJoinAbi, vaultSwapAbi } from "../chain/phuxVaultAbi";

export const PHUX_MODULE = {
  protocol: "PHUX",
  contracts: [
    { chainId: 369, address: PHUX_VAULT, abi: [...vaultSwapAbi, ...vaultJoinAbi, ...vaultExitAbi] },
    { chainId: 369, address: PHUX_ROUTE_FINDER, abi: routeFinderAbi },
  ],
  id: "phux-vault",
  type: "phux" as const,
  label: "PHUX Vault",
  law: "live · guided join/exit clear-sign · Vault 0x7F51… · swap needs userData paste",
  notes:
    "Join one-click USDC/WPLS · routeFinder + scan userData · swap raw paste",
} as const;
