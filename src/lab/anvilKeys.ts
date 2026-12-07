/**
 * Foundry Anvil account #0 — Test / demo HD only.
 * Never costume as hardware. Broadcast only via anvilSimBroadcast on :8545.
 */
import type { Hex } from "viem";
import { ANVIL_ACCOUNT_0 } from "./anvilAddress";

export { ANVIL_ACCOUNT_0 };

/**
 * Official Foundry Anvil #0 private key (public well-known test key).
 * Not a secret — still never ship to mainnet from this module.
 */
export const ANVIL_ACCOUNT_0_PK =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80" as const satisfies Hex;

export function isAnvilAccount0(addr: string | null | undefined): boolean {
  return !!addr && addr.toLowerCase() === ANVIL_ACCOUNT_0.toLowerCase();
}
