/**
 * Desk multi-chain — wrap viem/chains (don’t invent a registry).
 * Pulse (369) = product focus. Ethereum (1) = exit / peer home.
 * Full EVM catalog stays for paste/arm, but day-one UI is not every-L2 sprawl (B21).
 */
import type { Chain } from "viem";
import * as viemChains from "viem/chains";
import {
  DEFAULT_ETH_RPC_URL,
  ETH_MAINNET_CHAIN_ID,
  ETH_RPC_ENDPOINTS,
} from "./ethereum-rpc-endpoints";
import {
  DEFAULT_RPC_URL,
  LOCAL_RPC_URL,
  networkHttpRpcs,
  type RpcEndpoint,
} from "./rpc-endpoints";
import { PULSE_TEST_CHAIN_ID } from "../chain/testMarket";
import { PULSECHAIN } from "./pulsechain";

export type DeskChainProfile = {
  chainId: number;
  label: string;
  currency: string;
  explorer: string;
  defaultRpcUrl: string;
  httpRpcs: RpcEndpoint[];
  /** Pulse product surface — DEX/lend/HEX expect this. */
  home: boolean;
  /** viem slug when known */
  key?: string;
  testnet?: boolean;
};

function httpUrls(chain: Chain): string[] {
  const http = chain.rpcUrls?.default?.http;
  return Array.isArray(http) ? http.filter((u) => typeof u === "string") : [];
}

function explorerUrl(chain: Chain): string {
  const ex = chain.blockExplorers?.default?.url;
  return typeof ex === "string" ? ex : "";
}

function fromViem(key: string, chain: Chain): DeskChainProfile | null {
  const urls = httpUrls(chain);
  if (!urls.length && chain.id !== PULSECHAIN.chainId) {
    /* still list — operator pastes RPC if public list empty */
  }
  const defaultRpcUrl = urls[0] ?? "";
  const httpRpcs: RpcEndpoint[] = urls.map((url) => ({
    url,
    kind: "http" as const,
  }));
  return {
    chainId: chain.id,
    label: chain.name,
    currency: chain.nativeCurrency?.symbol ?? "ETH",
    explorer: explorerUrl(chain),
    defaultRpcUrl,
    httpRpcs,
    home: chain.id === PULSECHAIN.chainId,
    key,
    testnet: Boolean(chain.testnet),
  };
}

function isChain(x: unknown): x is Chain {
  return (
    typeof x === "object" &&
    x !== null &&
    "id" in x &&
    typeof (x as Chain).id === "number" &&
    "name" in x
  );
}

/** Full EVM catalog from viem — one profile per chain id (first key wins). */
function buildCatalog(): DeskChainProfile[] {
  const byId = new Map<number, DeskChainProfile>();

  for (const [key, val] of Object.entries(viemChains)) {
    if (!isChain(val)) continue;
    if (byId.has(val.id)) continue;
    const row = fromViem(key, val);
    if (row) byId.set(val.id, row);
  }

  /* Pulse: merge desk RPC pack + Anvil/Lite local on home profile */
  const pulse = byId.get(PULSECHAIN.chainId);
  const pulseRpcs: RpcEndpoint[] = [
    ...networkHttpRpcs(),
    ...(pulse?.httpRpcs ?? []).filter(
      (e) => !networkHttpRpcs().some((p) => p.url === e.url),
    ),
  ];
  byId.set(PULSECHAIN.chainId, {
    chainId: PULSECHAIN.chainId,
    label: PULSECHAIN.label,
    currency: PULSECHAIN.currency,
    explorer: PULSECHAIN.explorer,
    defaultRpcUrl: DEFAULT_RPC_URL,
    httpRpcs: pulseRpcs,
    home: true,
    key: "pulsechain",
    testnet: false,
  });

  /* ETH: ensure our allowlisted pack is present */
  const eth = byId.get(ETH_MAINNET_CHAIN_ID);
  const ethExtra = ETH_RPC_ENDPOINTS.filter(
    (e) => e.kind === "http" && !(eth?.httpRpcs.some((x) => x.url === e.url)),
  );
  byId.set(ETH_MAINNET_CHAIN_ID, {
    chainId: ETH_MAINNET_CHAIN_ID,
    label: eth?.label ?? "Ethereum",
    currency: eth?.currency ?? "ETH",
    explorer: eth?.explorer || "https://etherscan.io",
    defaultRpcUrl: eth?.defaultRpcUrl || DEFAULT_ETH_RPC_URL,
    httpRpcs: [...(eth?.httpRpcs ?? []), ...ethExtra],
    /* Peer home — not Pulse product shelf, but first-class arm target */
    home: false,
    key: eth?.key ?? "mainnet",
    testnet: false,
  });

  return [...byId.values()].sort((a, b) => {
    if (a.home !== b.home) return a.home ? -1 : 1;
    if (a.chainId === ETH_MAINNET_CHAIN_ID) return -1;
    if (b.chainId === ETH_MAINNET_CHAIN_ID) return 1;
    if (Boolean(a.testnet) !== Boolean(b.testnet)) return a.testnet ? 1 : -1;
    return a.label.localeCompare(b.label);
  });
}

export const DESK_CHAINS: readonly DeskChainProfile[] = buildCatalog();

const BY_ID = new Map(DESK_CHAINS.map((c) => [c.chainId, c]));

/** Day-one product arms — Pulse home + Ethereum exit. Not every L2. */
export const DESK_FOCUS_CHAIN_IDS = [
  PULSECHAIN.chainId,
  ETH_MAINNET_CHAIN_ID,
] as const;

/** Product lab chain — visible with “Show testnets”, not full EVM catalog sprawl. */
export const DESK_LAB_TESTNET_CHAIN_IDS = [PULSE_TEST_CHAIN_ID] as const;

export function isDeskFocusChain(chainId: number): boolean {
  return (DESK_FOCUS_CHAIN_IDS as readonly number[]).includes(chainId);
}

export const DEFAULT_DESK_CHAIN_ID: number = PULSECHAIN.chainId;

export function deskChainProfile(chainId: number): DeskChainProfile {
  const hit = BY_ID.get(chainId);
  if (hit) return hit;
  return {
    chainId,
    label: `Chain ${chainId}`,
    currency: "ETH",
    explorer: "",
    defaultRpcUrl: "",
    httpRpcs: [],
    home: false,
  };
}

export function isKnownDeskChain(chainId: number): boolean {
  return BY_ID.has(chainId);
}

/** Host allowlist seeds for vite rpc-proxy — every public HTTP RPC in the catalog. */
export function deskChainRpcHosts(): string[] {
  const hosts = new Set<string>();
  for (const c of DESK_CHAINS) {
    for (const ep of c.httpRpcs) {
      try {
        hosts.add(new URL(ep.url).host);
      } catch {
        /* skip */
      }
    }
  }
  hosts.add(new URL(LOCAL_RPC_URL).host);
  return [...hosts];
}

export function defaultRpcByChain(): Record<number, string> {
  const out: Record<number, string> = {};
  out[PULSECHAIN.chainId] = DEFAULT_RPC_URL;
  out[ETH_MAINNET_CHAIN_ID] = DEFAULT_ETH_RPC_URL;
  return out;
}

export function filterDeskChains(
  query: string,
  opts?: {
    includeTestnets?: boolean;
    /** When true (default), only Pulse + Ethereum unless fullCatalog. */
    focusOnly?: boolean;
    /** Opt-in every-EVM list — not the day-one product face. */
    fullCatalog?: boolean;
    limit?: number;
  },
): DeskChainProfile[] {
  const q = query.trim().toLowerCase();
  const includeTestnets = opts?.includeTestnets ?? false;
  const fullCatalog = opts?.fullCatalog ?? false;
  const focusOnly = opts?.focusOnly ?? !fullCatalog;
  const limit = opts?.limit ?? 80;
  const rows = DESK_CHAINS.filter((c) => {
    const labTestnet =
      includeTestnets &&
      (DESK_LAB_TESTNET_CHAIN_IDS as readonly number[]).includes(c.chainId);
    if (focusOnly && !isDeskFocusChain(c.chainId) && !labTestnet) return false;
    if (!includeTestnets && c.testnet && !c.home) return false;
    if (!q) return true;
    return (
      c.label.toLowerCase().includes(q) ||
      String(c.chainId).includes(q) ||
      (c.key?.toLowerCase().includes(q) ?? false) ||
      c.currency.toLowerCase().includes(q)
    );
  });
  return rows.slice(0, limit);
}

export { LOCAL_RPC_URL, PULSECHAIN };
