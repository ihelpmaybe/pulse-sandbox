/**
 * Chain address a desk card stands for, when we actually know one.
 * Websites with no contract stay null — those arrows stay a story.
 */
import type { Node } from "@xyflow/react";
import { HEX_TOKEN } from "../chain/hexGlobal";
import { NINE_MM_V2_ROUTER } from "../chain/nineMm";
import { OMNI_HOME_TOKEN_MEDIATOR } from "../chain/omnibridgeTx";
import { PULSEX_V2_ROUTER } from "../chain/pulsexPath";

const ADDR = /^0x[a-fA-F0-9]{40}$/;

/** Cards that are the connected signer when they have no address of their own. */
const SIGNER_IDS = new Set([
  "wallet-watch",
  "trezor-wallet",
  "trezor-from",
  "tx-history",
]);

export function isSignerCardId(id: string): boolean {
  return SIGNER_IDS.has(id);
}

export function isProtocolContractId(id: string): boolean {
  return id in CONTRACT_BY_ID;
}

const CONTRACT_BY_ID: Record<string, string> = {
  "trade-pulsex": PULSEX_V2_ROUTER,
  "trade-9mm": NINE_MM_V2_ROUTER,
  "pulse-hex": HEX_TOKEN,
  "pulse-bridge": OMNI_HOME_TOKEN_MEDIATOR,
};

function pick(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return ADDR.test(trimmed) ? trimmed.toLowerCase() : null;
}

export function nodeMoneyAddress(
  node: Node,
  deskAddress: string | null,
): string | null {
  const data = (node.data ?? {}) as Record<string, unknown>;
  const own = pick(data.address) ?? pick(data.overrideAddress);
  if (own) return own;
  const known = CONTRACT_BY_ID[node.id];
  if (known) return known.toLowerCase();
  if (SIGNER_IDS.has(node.id)) return pick(deskAddress);
  return null;
}
