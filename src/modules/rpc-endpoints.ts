import { ETH_RPC_ENDPOINTS } from "./ethereum-rpc-endpoints";
import { isLoopbackHostname, MINI_RPC_LOOPBACK_PORTS, miniRpcLoopbackPortAllowed } from "../lib/rpcUrlPolicy";

/** PulseChain (369) public RPC pack — HTTPS for probe; WSS listed, not POSTed. */

/**
 * Default local JSON-RPC port — **one listener only**.
 * Lite mini compose and Anvil lab fork both default here; stop one before starting the other.
 * To run both workflows, move Lite to another allowlisted loopback port ({@link MINI_RPC_LOOPBACK_PORTS})
 * or use the cache proxy on {@link CACHE_PROXY_RPC_URL} (cached reads, not a full node).
 */
export const LOCAL_RPC_DEFAULT_PORT = 8545;

/** Human-readable mutual-exclusion note (Network + Lite cards). */
export const LOCAL_RPC_PORT_COLLISION_NOTE =
  `Only one process on :${LOCAL_RPC_DEFAULT_PORT} — Lite mini compose OR Anvil lab fork, not both. ` +
  `Alternate loopback ports: ${MINI_RPC_LOOPBACK_PORTS.join(", ")}.`;

export { MINI_RPC_LOOPBACK_PORTS };

export const PULSE_DESK_CHAIN_ID = 369;

export type RpcEndpoint = {
  url: string;
  kind: "http" | "ws";
  /** Dropdown face — host alone when omitted. */
  label?: string;
  /**
   * Where the URL appears in UI.
   * - network = Network node public/lab picker
   * - lite = Lite RPC node only (still allowlisted for proxy)
   * - both = Network + Lite (local :8545 lab vs mini box)
   */
  face?: "network" | "lite" | "both";
};

/** Noted mini/self-host stack — DevJuyoung PulseChain Lite RPC. */
export const LITE_RPC_GITLAB =
  "https://gitlab.com/DevJuyoung/pulsechain-lite-rpc" as const;
export const LITE_RPC_COMPOSE_HINT =
  "deploy/docker-compose.yml" as const;
/** Project Pi shared lite (spare — not private). */
export const LITE_RPC_HOSTED = "https://rpc.lite.projectpi.xyz" as const;

/**
 * Optional local cache proxy (scripts/rpc-cache-proxy.mjs).
 * Repeated reads may hit cache; misses and freshness depend on upstream — not sovereign full.
 */
export const CACHE_PROXY_RPC_URL = "http://127.0.0.1:8546";

export const PULSE_RPC_ENDPOINTS: RpcEndpoint[] = [
  /**
   * Local :8545 — Anvil lab (Network) · Lite mini box (Lite RPC node).
   * {@link LOCAL_RPC_PORT_COLLISION_NOTE} Desk never auto-starts either.
   */
  {
    url: "http://127.0.0.1:8545",
    kind: "http",
    label: "Local :8545 · Lite or Anvil (one at a time)",
    face: "both",
  },
  {
    url: CACHE_PROXY_RPC_URL,
    kind: "http",
    label: "Cache proxy :8546",
    face: "network",
  },
  {
    url: LITE_RPC_HOSTED,
    kind: "http",
    label: "Lite · Project Pi (shared)",
    face: "lite",
  },
  { url: "https://pulsechain-rpc.publicnode.com", kind: "http", face: "network" },
  /* WSS = display-only · never POST via /rpc-proxy */
  { url: "wss://rpc.hairylabs.io/ws", kind: "ws" },
  { url: "https://rpc.hairylabs.io", kind: "http", face: "network" },
  { url: "https://rpc.pulsechain.com", kind: "http", face: "network" },
  { url: "wss://one.valve.city/rpc/vk_demo/evm/369", kind: "ws" },
  { url: "https://builder.pulsonic.cloud/rpc", kind: "http", face: "network" },
  { url: "https://lb.routeme.sh/rpc/evm/369", kind: "http", face: "network" },
  { url: "https://rpc.pulseheartbeat.com", kind: "http", face: "network" },
  {
    url: "https://rpc.owlracle.info/pulse/70d38ce1826c4a60bb2a8e05a6c8b20f",
    kind: "http",
    face: "network",
  },
  { url: "https://rpc.degenprotocol.io", kind: "http", face: "network" },
  { url: "https://rpc.pulsechainrpc.com", kind: "http", face: "network" },
  { url: "https://rpc.swiftnodes.io/rpc/pulsechain", kind: "http", face: "network" },
  { url: "https://pls-rpc369.xyz", kind: "http", face: "network" },
  { url: "wss://pulsechain-rpc.publicnode.com", kind: "ws" },
  { url: "https://one.valve.city/rpc/vk_demo/evm/369", kind: "http", face: "network" },
  { url: "https://369.rpc.thirdweb.com", kind: "http", face: "network" },
];

export const DEFAULT_RPC_URL = "https://pulsechain-rpc.publicnode.com";

/** Local JSON-RPC — Lite self-host or Anvil. */
export const LOCAL_RPC_URL = "http://127.0.0.1:8545";
/** @deprecated alias — same socket as LOCAL_RPC_URL */
export const ANVIL_RPC_URL = LOCAL_RPC_URL;

/** Present on disk; desk does not auto-run it. */
export const LAB_ANVIL_SCRIPT = "scripts/lab-fork-swap.ps1";

export function sameRpcUrl(a: string, b: string): boolean {
  try {
    return new URL(a.trim()).href === new URL(b.trim()).href;
  } catch {
    return a.trim() === b.trim();
  }
}

export function isLocalRpc(url: string): boolean {
  return sameRpcUrl(url, LOCAL_RPC_URL);
}

/** Desk-attached mini / lab JSON-RPC on allowlisted loopback ports. */
export function isAttachedMiniRpc(url: string): boolean {
  try {
    const u = new URL(url.trim());
    if (!isLoopbackHostname(u.hostname)) return false;
    const port = u.port || (u.protocol === "https:" ? "443" : "80");
    return miniRpcLoopbackPortAllowed(u.hostname, port);
  } catch {
    return false;
  }
}

/** @deprecated use isLocalRpc — Anvil and Lite share :8545 */
export function isLabAnvilRpc(url: string): boolean {
  return isLocalRpc(url);
}

export function isLiteHostedRpc(url: string): boolean {
  return sameRpcUrl(url, LITE_RPC_HOSTED);
}

export function isCacheProxyRpc(url: string): boolean {
  return sameRpcUrl(url, CACHE_PROXY_RPC_URL);
}

/** Network node picker — public pack + Anvil lab. Lite hosted stays off this list. */
export function networkHttpRpcs(): RpcEndpoint[] {
  return PULSE_RPC_ENDPOINTS.filter(
    (e) =>
      e.kind === "http" &&
      (e.face === "network" || e.face === "both" || e.face == null),
  );
}

export function httpRpcUrls(): string[] {
  return PULSE_RPC_ENDPOINTS.filter((e) => e.kind === "http").map((e) => e.url);
}

/** Try next HTTP endpoints from the allowlist (skip local unless active is local). */
export function rpcFailoverCandidates(activeUrl: string): string[] {
  const http = httpRpcUrls();
  const idx = http.indexOf(activeUrl);
  const rotated =
    idx >= 0
      ? [...http.slice(idx + 1), ...http.slice(0, idx)]
      : http.filter((u) => u !== activeUrl);
  if (isLocalRpc(activeUrl) || isCacheProxyRpc(activeUrl)) return rotated;
  /** G1 soft fail — mini/lite off: rotation stays on public network faces only. */
  return rotated.filter(
    (u) => !isLocalRpc(u) && !isLiteHostedRpc(u) && !isCacheProxyRpc(u),
  );
}

/**
 * Host allowlist for dev `POST /rpc-proxy` — must match HTTP entries in `PULSE_RPC_ENDPOINTS`.
 * WSS hosts are excluded (no JSON-RPC POST). Local + Lite hosted included.
 */
export const RPC_ALLOW_HOSTS = [
  ...new Set(
    [...PULSE_RPC_ENDPOINTS, ...ETH_RPC_ENDPOINTS]
      .filter((e) => e.kind === "http")
      .map((e) => new URL(e.url).host),
  ),
];
