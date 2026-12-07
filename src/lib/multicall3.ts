/**
 * PulseChain Multicall3 — batch eth_call via desk rpcCall (polite slot).
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  multicall3Abi,
  type Address,
  type Hex,
} from "viem";
import { pulsechain } from "viem/chains";
import { rpcCall } from "./rpcCall";

export type Aggregate3Call = {
  target: Address;
  allowFailure?: boolean;
  callData: Hex;
};

export type Aggregate3Result = {
  success: boolean;
  returnData: Hex;
};

export const PULSE_MULTICALL3 =
  pulsechain.contracts.multicall3.address satisfies Address;

export type RpcBlockTag = "latest" | "pending" | Hex;

export async function aggregate3(
  rpcUrl: string,
  calls: readonly Aggregate3Call[],
  blockTag: RpcBlockTag = "latest",
): Promise<{ ok: true; rows: Aggregate3Result[] } | { ok: false; error: string }> {
  if (!calls.length) return { ok: true, rows: [] };
  const data = encodeFunctionData({
    abi: multicall3Abi,
    functionName: "aggregate3",
    args: [
      calls.map((c) => ({
        target: c.target,
        allowFailure: c.allowFailure ?? true,
        callData: c.callData,
      })),
    ],
  });
  const response = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: PULSE_MULTICALL3, data },
    blockTag,
  ]);
  if (!response.ok) return response;
  if (!response.result || response.result === "0x") {
    return { ok: false, error: "empty multicall3 response" };
  }
  try {
    const rows = decodeFunctionResult({
      abi: multicall3Abi,
      functionName: "aggregate3",
      data: response.result,
    });
    if (rows.length !== calls.length) {
      return { ok: false, error: "multicall3 length mismatch" };
    }
    return { ok: true, rows: rows.map((row) => ({ ...row })) };
  } catch {
    return { ok: false, error: "multicall3 decode failed" };
  }
}