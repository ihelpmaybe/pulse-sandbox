/**
 * Pinned eth_call reads — Multicall3 batch on Pulse (369), serial fallback.
 * Prefer batching when chainId is 369 (local mini RPC tolerates heavier batches).
 */
import type { Address, Hex } from "viem";
import { PULSE_DESK_CHAIN_ID, isLocalRpc } from "../modules/rpc-endpoints";
import { aggregate3 } from "./multicall3";
import { rpcCall } from "./rpcCall";

export type PinnedCall = {
  target: Address;
  data: Hex;
  label?: string;
};

export type PinnedCallResult =
  | { ok: true; data: Hex }
  | { ok: false; error: string };

export async function pinnedEthCall(
  rpcUrl: string,
  target: Address,
  data: Hex,
): Promise<PinnedCallResult> {
  const call = await rpcCall<string>(rpcUrl, "eth_call", [
    { to: target, data },
    "latest",
  ]);
  if (!call.ok) return call;
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "empty eth_call" };
  }
  return { ok: true, data: call.result as Hex };
}

function callError(call: PinnedCall, index: number): string {
  return call.label ?? `call[${index}]`;
}

/** Batch contract reads; on Pulse 369 tries Multicall3 first (stronger preference on local RPC). */
export async function batchPinnedEthCalls(
  rpcUrl: string,
  chainId: number,
  calls: readonly PinnedCall[],
): Promise<PinnedCallResult[]> {
  if (calls.length === 0) return [];
  const tryBatch =
    chainId === PULSE_DESK_CHAIN_ID &&
    calls.length > 1 &&
    (isLocalRpc(rpcUrl) || calls.length >= 3);

  if (tryBatch) {
    const batch = await aggregate3(
      rpcUrl,
      calls.map((c) => ({
        target: c.target,
        allowFailure: true,
        callData: c.data,
      })),
    );
    if (batch.ok) {
      return batch.rows.map((row, index) =>
        row.success && row.returnData !== "0x"
          ? { ok: true as const, data: row.returnData }
          : {
              ok: false as const,
              error: `Read failed: ${callError(calls[index]!, index)}`,
            },
      );
    }
  }

  const out: PinnedCallResult[] = [];
  for (let i = 0; i < calls.length; i++) {
    const c = calls[i]!;
    out.push(await pinnedEthCall(rpcUrl, c.target, c.data));
  }
  return out;
}