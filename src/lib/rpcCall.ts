/** JSON-RPC via allowlisted /rpc-proxy — coalesced + capped. */

import {
  coalesce,
  maybeLogPoliteStats,
  POLITE,
  retryAfterMs,
  sleep,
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
  /** Click-driven calls other than eth_call may skip the background queue. */
  opts?: { ttlMs?: number; bypassCache?: boolean; user?: boolean },
): Promise<{ ok: true; result: T } | { ok: false; error: string }> {
  const ttl =
    opts?.bypassCache || !READ_METHODS.has(method)
      ? 0
      : (opts?.ttlMs ?? POLITE.rpcTtlMs);
  const key = `rpc:${rpcUrl}:${method}:${JSON.stringify(params)}`;
  const user = opts?.user === true && method !== "eth_call";

  const run = async () => {
    const exec = async () => {
      try {
        const body = JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method,
          params,
        });
        const send = (url: string) =>
          fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body,
            signal: AbortSignal.timeout(12_000),
          });
        const post = async (url: string) => {
          for (let attempt = 0; ; attempt++) {
            if (!user) await waitRpcHostBudget(rpcUrl);
            const response = user ? await send(url) : await withRpcSlot(() => send(url));
            if (method !== "eth_call" || response.status !== 429 || attempt >= 2) return response;
            const delay = retryAfterMs(response, attempt);
            if (delay > 60_000) return response;
            await sleep(delay);
          }
        };
        const proxy = `/rpc-proxy?url=${encodeURIComponent(rpcUrl)}`;
        let r: Response;
        try {
          r = await post(proxy);
        } catch (e) {
          if (
            e instanceof DOMException &&
            (e.name === "TimeoutError" || e.name === "AbortError")
          ) {
            throw e;
          }
          r = await post(rpcUrl);
        }
        if (r.status === 404) r = await post(rpcUrl);
        if (!r.ok) return { ok: false as const, error: `HTTP ${r.status}` };
        const j = (await r.json()) as {
          result?: T;
          error?: { message?: string };
        } | null;
        if (typeof j !== "object" || j === null) {
          return { ok: false as const, error: "Invalid JSON-RPC response" };
        }
        if (j.error) {
          const message = typeof j.error.message === "string" ? j.error.message : "";
          return { ok: false as const, error: message.replace(/\s+/g, " ").trim().slice(0, 200) || "RPC returned an error" };
        }
        if (!Object.hasOwn(j, "result")) {
          return { ok: false as const, error: "RPC response omitted the result" };
        }
        return { ok: true as const, result: j.result as T };
      } catch (e) {
        return {
          ok: false as const,
          error: e instanceof Error ? e.message : String(e),
        };
      }
    };
    return exec();
  };

  if (ttl <= 0) return run();
  const out = await coalesce(key, ttl, run, (value) => value.ok);
  maybeLogPoliteStats("rpc");
  return out;
}
