import { rpcFailoverCandidates } from "../modules/rpc-endpoints";
import { waitRpcHostBudget, withRpcSlot } from "./polite";

export type PingResult = {
  ok: boolean;
  chainId?: number;
  height?: number;
  latencyMs?: number;
  error?: string;
};

export type PingResolved = PingResult & {
  url: string;
  failover?: boolean;
  tried?: number;
  activeChainId?: number;
};

const pendingProbes = new Map<string, Promise<PingResult>>();

export function pingHttpRpc(
  rpcUrl: string,
  expectChainId = 369,
): Promise<PingResult> {
  const key = JSON.stringify([rpcUrl, expectChainId]);
  const pending = pendingProbes.get(key);
  if (pending) return pending;

  const probe = probeHttpRpc(rpcUrl, expectChainId).finally(() => {
    pendingProbes.delete(key);
  });
  pendingProbes.set(key, probe);
  return probe;
}

async function probeHttpRpc(
  rpcUrl: string,
  expectChainId: number,
): Promise<PingResult> {
  const started = performance.now();
  const proxy = `/rpc-proxy?url=${encodeURIComponent(rpcUrl)}`;

  try {
    const post = async (method: string, id: number) => {
      await waitRpcHostBudget(rpcUrl);
      return withRpcSlot(async () => {
        const r = await fetch(proxy, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id, method, params: [] }),
          signal: AbortSignal.timeout(12_000),
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const j = (await r.json()) as {
          result?: string;
          error?: { message: string };
        };
        if (j.error) throw new Error(j.error.message);
        if (!j.result) throw new Error("empty");
        return j.result;
      });
    };

    // Sequential under slot budget — avoid parallel stampede on one host.
    const chainHex = await post("eth_chainId", 1);
    if (typeof chainHex !== "string" || !/^0x[0-9a-f]+$/i.test(chainHex)) {
      throw new Error("RPC returned an invalid chain ID");
    }
    const chainId = Number(chainHex);
    if (!Number.isSafeInteger(chainId)) throw new Error("RPC returned an invalid chain ID");

    if (chainId !== expectChainId) {
      return {
        ok: false,
        chainId,
        latencyMs: Math.round(performance.now() - started),
        error: `chainId ${chainId}`,
      };
    }
    const blockHex = await post("eth_blockNumber", 2);
    if (typeof blockHex !== "string" || !/^0x[0-9a-f]+$/i.test(blockHex)) {
      throw new Error("RPC returned an invalid block height");
    }
    const height = Number(blockHex);
    if (!Number.isSafeInteger(height)) throw new Error("RPC returned an invalid block height");
    const latencyMs = Math.round(performance.now() - started);
    return { ok: true, chainId, height, latencyMs };
  } catch (e) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - started),
      error: e instanceof Error ? e.message : "fail",
    };
  }
}

/** Probe active URL, then at most a few failover candidates (don’t spray all RPCs). */
const FAILOVER_MAX = 3;

export async function pingHttpRpcWithFailover(
  activeUrl: string,
  expectChainId = 369,
  /** When set (e.g. ETH pack), skip Pulse allowlist rotation. */
  candidateUrls?: string[],
): Promise<PingResolved> {
  const rest =
    candidateUrls !== undefined
      ? candidateUrls.filter((u) => u !== activeUrl)
      : rpcFailoverCandidates(activeUrl);
  const chain = [activeUrl, ...rest];
  const urls = [...new Set(chain)].slice(0, FAILOVER_MAX);
  let active: PingResult = { ok: false, error: "no rpc candidates" };
  for (let i = 0; i < urls.length; i++) {
    const r = await pingHttpRpc(urls[i], expectChainId);
    if (r.ok) {
      return { ...r, url: urls[i], failover: i > 0, tried: i + 1, activeChainId: active.chainId };
    }
    if (i === 0) active = r;
  }
  return { ...active, url: activeUrl, tried: urls.length };
}
