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
};

export async function pingHttpRpc(
  rpcUrl: string,
  expectChainId = 369,
): Promise<PingResult> {
  const started = performance.now();
  const proxy = `/rpc-proxy?url=${encodeURIComponent(rpcUrl)}`;

  try {
    const post = async (method: string, id: number) =>
      withRpcSlot(async () => {
        await waitRpcHostBudget(rpcUrl);
        const r = await fetch(proxy, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id, method, params: [] }),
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

    // Sequential under slot budget — avoid parallel stampede on one host.
    const chainHex = await post("eth_chainId", 1);
    const blockHex = await post("eth_blockNumber", 2);
    const chainId = Number.parseInt(chainHex, 16);
    const height = Number.parseInt(blockHex, 16);
    const latencyMs = Math.round(performance.now() - started);

    if (chainId !== expectChainId) {
      return {
        ok: false,
        chainId,
        height,
        latencyMs,
        error: `chainId ${chainId}`,
      };
    }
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
    candidateUrls && candidateUrls.length > 0
      ? candidateUrls.filter((u) => u !== activeUrl)
      : rpcFailoverCandidates(activeUrl);
  const chain = [activeUrl, ...rest];
  const urls = [...new Set(chain)].slice(0, FAILOVER_MAX);
  let last: PingResult = { ok: false, error: "no rpc candidates" };
  for (let i = 0; i < urls.length; i++) {
    const r = await pingHttpRpc(urls[i], expectChainId);
    if (r.ok) {
      return { ...r, url: urls[i], failover: i > 0, tried: i + 1 };
    }
    last = r;
  }
  return { ...last, url: activeUrl, tried: urls.length };
}
