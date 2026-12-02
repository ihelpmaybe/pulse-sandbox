/**
 * Chain address a desk card stands for, when we actually know one.
 * Websites with no contract stay null — those arrows stay a story / path.
 */
import type { Node } from "@xyflow/react";
import { HEDRON_CONTRACTS } from "../chain/hedron";
import { HEX_TOKEN } from "../chain/hexGlobal";
import { ICOSA_CONTRACT } from "../chain/icosa";
import { LL_CONTRACTS } from "../chain/liquidLoans";
import { MAXIMUS_TEAM } from "../chain/maximus";
import { NINE_MM_V2_ROUTER } from "../chain/nineMm";
import { OMNI_HOME_TOKEN_MEDIATOR } from "../chain/omnibridgeTx";
import { PHAME_POSITION_ROUTER } from "../chain/phame";
import { PHIAT_LENDING_POOL } from "../chain/phiat";
import { PHUX_VAULT } from "../chain/phuxAddresses";
import { PC_EARN } from "../chain/powercityCdp";
import { PULSEX_V2_ROUTER } from "../chain/pulsexPath";
import { TREZOR_TO_ID } from "../modules/trezor-hop";

const ADDR = /^0x[a-fA-F0-9]{40}$/;

/** Cards that are the connected signer when they have no address of their own. */
const SIGNER_IDS = new Set([
  "wallet-watch",
  "trezor-wallet",
  "trezor-from",
  "tx-history",
]);

/** DEX routers — receive-coin prefers inbound to the wallet. */
export const DEX_ROUTER_IDS = new Set(["trade-pulsex", "trade-9mm"]);

export function isSignerCardId(id: string): boolean {
  return SIGNER_IDS.has(id);
}

export function isProtocolContractId(id: string): boolean {
  return id in CONTRACT_BY_ID || id === TREZOR_TO_ID;
}

export function isDexRouterId(id: string): boolean {
  return DEX_ROUTER_IDS.has(id);
}

export function isHexStakeId(id: string): boolean {
  return id === "pulse-hex";
}

/** Liquid Loans vault — money arrow cites PLS/WPLS coll, not USDL debt. */
export function isLiquidLoansId(id: string): boolean {
  return id === "lend-liquidloans";
}

/**
 * Path doors — no single contract. Never money-flip these edges.
 * ProveX, Coinbase, Coast, and other story corridors.
 */
export function isPathStoryModuleId(id: string): boolean {
  return (
    id === "bridge-provex" ||
    id === "onramp-coinbase" ||
    id === "onramp-kraken" ||
    id === "entry-0xcoast" ||
    id.startsWith("entry-") ||
    id.startsWith("onramp-")
  );
}

/** Earn / hex stack shelf cards — hours-001 auto money-edge set */
export const EARN_PROTOCOL_IDS = [
  "lend-liquidloans",
  "lend-phiat",
  "lend-powercity",
  "phux-vault",
  "perp-phame",
  "pulse-hex",
  "hex-hedron",
  "hex-icosa",
  "stake-maximus",
] as const;

const CONTRACT_BY_ID: Record<string, string> = {
  "trade-pulsex": PULSEX_V2_ROUTER,
  "trade-9mm": NINE_MM_V2_ROUTER,
  "pulse-hex": HEX_TOKEN,
  "pulse-bridge": OMNI_HOME_TOKEN_MEDIATOR,
  /* hours-001 / 064 — earn cards with real contracts */
  "lend-liquidloans": LL_CONTRACTS.borrowerOperations,
  "lend-phiat": PHIAT_LENDING_POOL,
  "hex-hedron": HEDRON_CONTRACTS.hedron,
  "hex-icosa": ICOSA_CONTRACT,
  "stake-maximus": MAXIMUS_TEAM,
  "phux-vault": PHUX_VAULT,
  "perp-phame": PHAME_POSITION_ROUTER,
  "lend-powercity": PC_EARN.borrowerOperations,
};

export function earnProtocolHasContract(id: string): boolean {
  return id in CONTRACT_BY_ID;
}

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
  /* hours-016 — LP card money = active pair (LP token), stamped after pool read */
  if (node.id === "trade-pulsex-lp" || node.type === "pulsex-lp") {
    return pick(data.pairAddress);
  }
  const known = CONTRACT_BY_ID[node.id];
  if (known) return known.toLowerCase();
  if (SIGNER_IDS.has(node.id)) return pick(deskAddress);
  return null;
}
