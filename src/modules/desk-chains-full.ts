/**
 * Full EVM chain catalog backed by viem/chains.
 * Loaded on demand in the browser and synchronously by server/CLI scripts.
 */
import type { Chain } from "viem";
import * as viemChains from "viem/chains";
import type { DeskChainProfile } from "./desk-chains";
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
import { PULSECHAIN } from "./pulsechain";

function httpUrls(chain: Chain): string[] {
  const http = chain.rpcUrls?.default?.http;
  return Array.isArray(http) ? http.filter((u) => typeof u === "string") : [];
}

function explorerUrl(chain: Chain): string {
  const ex = chain.blockExplorers?.default?.url;
  return typeof ex === "string" ? ex : "";
}

function fromViem(key: string, chain: Chain): DeskChainProfile {
  const urls = httpUrls(chain);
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
export function buildFullDeskChains(): DeskChainProfile[] {
  const byId = new Map<number, DeskChainProfile>();

  for (const [key, val] of Object.entries(viemChains)) {
    if (!isChain(val)) continue;
    if (byId.has(val.id)) continue;
    byId.set(val.id, fromViem(key, val));
  }

  /* Pulse: merge desk RPC pack + Anvil/Lite local on home profile */
  const pulse = byId.get(PULSECHAIN.chainId);
  const pulseDeskRpcs = networkHttpRpcs();
  const pulseRpcs: RpcEndpoint[] = [
    ...pulseDeskRpcs,
    ...(pulse?.httpRpcs ?? []).filter(
      (e) => !pulseDeskRpcs.some((p) => p.url === e.url),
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

  /* ETH: ensure allowlisted HTTP pack is present */
  const eth = byId.get(ETH_MAINNET_CHAIN_ID);
  const ethExtra = ETH_RPC_ENDPOINTS.filter(
    (e) => e.kind === "http" && !eth?.httpRpcs.some((x) => x.url === e.url),
  );
  byId.set(ETH_MAINNET_CHAIN_ID, {
    chainId: ETH_MAINNET_CHAIN_ID,
    label: eth?.label ?? "Ethereum",
    currency: eth?.currency ?? "ETH",
    explorer: eth?.explorer || "https://etherscan.io",
    defaultRpcUrl: eth?.defaultRpcUrl || DEFAULT_ETH_RPC_URL,
    httpRpcs: [...(eth?.httpRpcs ?? []), ...ethExtra],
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

let cachedCatalog: readonly DeskChainProfile[] | null = null;
let cachedById: Map<number, DeskChainProfile> | null = null;

function ensureCatalog(): {
  chains: readonly DeskChainProfile[];
  byId: Map<number, DeskChainProfile>;
} {
  if (!cachedCatalog || !cachedById) {
    const built = buildFullDeskChains();
    cachedCatalog = built;
    cachedById = new Map(built.map((c) => [c.chainId, c]));
  }
  return { chains: cachedCatalog, byId: cachedById };
}

export function loadFullViemChains(): readonly DeskChainProfile[] {
  return ensureCatalog().chains;
}

export function fullDeskChainProfile(chainId: number): DeskChainProfile {
  const hit = ensureCatalog().byId.get(chainId);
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

/** Host allowlist seeds for RPC proxy — every public HTTP RPC in the full catalog. */
export function fullDeskChainRpcHosts(): string[] {
  const hosts = new Set<string>();
  for (const c of ensureCatalog().chains) {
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

export const deskChainProfile = fullDeskChainProfile;
export const deskChainRpcHosts = fullDeskChainRpcHosts;
