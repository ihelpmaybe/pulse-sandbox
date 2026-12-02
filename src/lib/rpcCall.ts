/** JSON-RPC via allowlisted /rpc-proxy — coalesced + capped. */

import {
  coalesce,
  maybeLogPoliteStats,
  POLITE,
  waitRpcHostBudget,
  withRpcSlot,
} from "./polite";

const READ_METHODS = new Set([
  "eth_call",
  "eth_blockNumber",
  "eth_chainId",
  "eth_gasPrice",
  "eth_getBalance",
  "eth_getBlockByHash",
  "eth_getBlockByNumber",
  "eth_getCode",
  "eth_getTransactionCount",
  "eth_estimateGas",
]);

export async function rpcCall<T = unknown>(
  rpcUrl: string,
  method: string,
  params: unknown[] = [],
  /** user=true skips host budget + rpc slot (click-driven reads only). */
  opts?: { ttlMs?: number; bypassCache?: boolean; user?: boolean },
): Promise<{ ok: true; result: T } | { ok: false; error: string }> {
  const ttl =
    opts?.bypassCache || !READ_METHODS.has(method)
      ? 0
      : (opts?.ttlMs ?? POLITE.rpcTtlMs);
  const key = `rpc:${rpcUrl}:${method}:${JSON.stringify(params)}`;
  const user = opts?.user === true;

  const run = async () => {
    if (!user) await waitRpcHostBudget(rpcUrl);
    const exec = async () => {
      try {
        const body = JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method,
          params,
        });
        const post = (url: string) =>
          fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body,
            signal: AbortSignal.timeout(12_000),
          });
        const proxy = `/rpc-proxy?url=${encodeURIComponent(rpcUrl)}`;
        let r: Response;
        try {
          r = await post(proxy);
        } catch {
          r = await post(rpcUrl);
        }
        if (r.status === 404) r = await post(rpcUrl);
        if (!r.ok) return { ok: false as const, error: `HTTP ${r.status}` };
        const j = (await r.json()) as {
          result?: T;
          error?: { message?: string };
        };
        if (j.error) {
          return { ok: false as const, error: j.error.message || "rpc error" };
        }
        return { ok: true as const, result: j.result as T };
      } catch (e) {
        return {
          ok: false as const,
          error: e instanceof Error ? e.message : String(e),
        };
      }
    };
    if (user) return exec();
    return withRpcSlot(exec);
  };

  if (ttl <= 0) return run();
  const out = await coalesce(key, ttl, run);
  maybeLogPoliteStats("rpc");
  return out;
}
