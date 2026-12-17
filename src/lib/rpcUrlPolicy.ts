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

function parseIpv4(host: string): [number, number, number, number] | null {
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(host);
  if (!m) return null;
  const parts = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])] as const;
  if (parts.some((octet) => octet > 255)) return null;
  return [parts[0], parts[1], parts[2], parts[3]];
}

function isIpv4MappedLoopback(host: string): boolean {
  const bare = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
  if (/^::ffff:127\.\d+\.\d+\.\d+$/.test(bare)) {
    return parseIpv4(bare.slice("::ffff:".length)) !== null;
  }
  return /^::ffff:7f[0-9a-f]{2}:[0-9a-f]{1,4}$/.test(bare);
}

function isIpv4MappedMetadataOrUnspecified(host: string): boolean {
  const bare = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
  if (bare === "::" || bare === "0:0:0:0:0:0:0:0") return true;
  if (bare === "::ffff:0:0" || bare === "::ffff:0.0.0.0") return true;
  if (/^::ffff:a9fe:[0-9a-f]{1,4}$/.test(bare)) return true;
  if (/^::ffff:169\.254\.\d+\.\d+$/.test(bare)) return true;
  if (bare === "fd00:ec2::254") return true;
  if (/^fe[89ab][0-9a-f]:/.test(bare)) return true;
  return false;
}

export function isLoopbackHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "::1" ||
    host === "[::1]" ||
    isIpv4MappedLoopback(host)
  ) {
    return true;
  }
  const ip = parseIpv4(host);
  return ip !== null && ip[0] === 127;
}

export function miniRpcLoopbackPortAllowed(hostname: string, port: string): boolean {
  if (!isLoopbackHostname(hostname)) return true;
  if (!port) return false;
  const parsed = Number(port);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65535 &&
    MINI_RPC_PORT_SET.has(parsed);
}

const METADATA_HOSTS = new Set([
  "0.0.0.0",
  "169.254.169.254",
  "metadata.google.internal",
  "metadata.goog",
]);

function isBlockedHost(host: string): boolean {
  if (METADATA_HOSTS.has(host) || host.startsWith("169.254.")) return true;
  return isIpv4MappedMetadataOrUnspecified(host);
}

export function isLanOrLocal(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (isLoopbackHostname(host)) return true;
  const ip = parseIpv4(host);
  if (!ip) return false;
  const [a, b] = ip;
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
  if (isBlockedHost(host)) {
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
