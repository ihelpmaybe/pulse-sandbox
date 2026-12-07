/**
 * Which RPC URLs the local proxy may call.
 * Catalog hosts, any public https endpoint, and http only on this machine or the LAN.
 * Loopback HTTP RPC is limited to mini-RPC ports (Lite / Anvil / alternate local binds).
 */

/** Mini RPC + lab fork sockets on this machine — keep in sync with serve-desk.ps1 fallback. */
export const MINI_RPC_LOOPBACK_PORTS: readonly number[] = [
  8545, 8546, 8555, 18545,
] as const;

const MINI_RPC_PORT_SET = new Set<number>(MINI_RPC_LOOPBACK_PORTS);

export function isLoopbackHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
}

export function miniRpcLoopbackPortAllowed(hostname: string, port: string): boolean {
  if (!isLoopbackHostname(hostname)) return true;
  if (!port) return false;
  const parsed = Number(port);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65535 &&
    MINI_RPC_PORT_SET.has(parsed);
}

const METADATA_HOSTS = new Set([
  "169.254.169.254",
  "metadata.google.internal",
]);

export function isLanOrLocal(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host === "::1" || host === "[::1]") return true;
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(host);
  if (!m) return false;
  if (m.slice(1).some(octet => Number(octet) > 255)) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (a === 10 || a === 127) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

/** RpcCorner CUSTOM_KEY paste — same gate as dev /rpc-proxy (https unless LAN). */
export function customRpcPasteAllowed(
  target: string,
): ReturnType<typeof rpcProxyAllowed> {
  return rpcProxyAllowed(target, []);
}

export function rpcProxyAllowed(
  target: string,
  _catalogHosts: readonly string[],
): { ok: true } | { ok: false; error: string } {
  let url: URL;
  try {
    url = new URL(target);
  } catch {
    return { ok: false, error: "bad url" };
  }
  if (url.username || url.password) {
    return { ok: false, error: "no user or password in the url" };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return { ok: false, error: "http or https only" };
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (METADATA_HOSTS.has(host) || host.startsWith("169.254.")) {
    return { ok: false, error: "blocked host" };
  }
  if (url.protocol === "http:" && !isLanOrLocal(host)) {
    return { ok: false, error: "custom public RPC must be https" };
  }
  if (url.protocol === "http:" && isLoopbackHostname(host) &&
      !miniRpcLoopbackPortAllowed(host, url.port)) {
    return {
      ok: false,
      error: `loopback mini RPC must use port ${MINI_RPC_LOOPBACK_PORTS.join(", ")}`,
    };
  }
  return { ok: true };
}
