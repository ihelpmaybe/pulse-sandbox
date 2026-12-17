/**
 * Desk multi-chain — wrap viem/chains lazily (don’t invent a registry).
 * Pulse (369) = product focus. Ethereum (1) = exit / peer home.
 * Full EVM catalog stays for paste/arm, but day-one UI is not every-L2 sprawl (B21).
 */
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

const PULSE_TEST_RPC_URL = "https://rpc.v4.testnet.pulsechain.com";

/** Core startup seed (focus + lab chains) — keeps viem/chains out of initial bundle. */
function buildCoreSeed(): DeskChainProfile[] {
  const ethHttpRpcs: RpcEndpoint[] = ETH_RPC_ENDPOINTS.filter(
    (e) => e.kind === "http",
  );
  return [
    {
      chainId: PULSECHAIN.chainId,
      label: PULSECHAIN.label,
      currency: PULSECHAIN.currency,
      explorer: PULSECHAIN.explorer,
      defaultRpcUrl: DEFAULT_RPC_URL,
      httpRpcs: networkHttpRpcs(),
      home: true,
      key: "pulsechain",
      testnet: false,
    },
    {
      chainId: ETH_MAINNET_CHAIN_ID,
      label: "Ethereum",
      currency: "ETH",
      explorer: "https://etherscan.io",
      defaultRpcUrl: DEFAULT_ETH_RPC_URL,
      httpRpcs: ethHttpRpcs,
      home: false,
      key: "mainnet",
      testnet: false,
    },
    {
      chainId: PULSE_TEST_CHAIN_ID,
      label: "PulseChain V4",
      currency: "v4PLS",
      explorer: "https://scan.v4.testnet.pulsechain.com",
      defaultRpcUrl: PULSE_TEST_RPC_URL,
      httpRpcs: [{ url: PULSE_TEST_RPC_URL, kind: "http" }],
      home: false,
      key: "pulsechainV4",
      testnet: true,
    },
  ];
}

const deskChainsStore: DeskChainProfile[] = buildCoreSeed();

export const DESK_CHAINS: readonly DeskChainProfile[] = deskChainsStore;

const BY_ID = new Map<number, DeskChainProfile>(
  deskChainsStore.map((c) => [c.chainId, c]),
);

let fullCatalogLoaded = false;
let fullCatalogPromise: Promise<readonly DeskChainProfile[]> | null = null;

export function isFullDeskCatalogLoaded(): boolean {
  return fullCatalogLoaded;
}

/** Dynamically load the full viem/chains catalog and merge into DESK_CHAINS / BY_ID in place. */
export function loadFullDeskChains(): Promise<readonly DeskChainProfile[]> {
  if (fullCatalogLoaded) return Promise.resolve(DESK_CHAINS);
  if (!fullCatalogPromise) {
    fullCatalogPromise = import("./desk-chains-full")
      .then((m) => {
        const full = m.buildFullDeskChains();
        deskChainsStore.length = 0;
        deskChainsStore.push(...full);
        BY_ID.clear();
        for (const c of full) BY_ID.set(c.chainId, c);
        fullCatalogLoaded = true;
        return DESK_CHAINS;
      })
      .catch((err) => {
        fullCatalogPromise = null;
        throw err;
      });
  }
  return fullCatalogPromise;
}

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

/** Host allowlist seeds for loaded chains — server/CLI uses desk-chains-full for complete catalog. */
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
