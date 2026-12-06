import { decodeFunctionResult, encodeFunctionData, multicall3Abi, type Address } from "viem";
import { pulsechain } from "viem/chains";
import { rpcCall } from "../lib/rpcCall";

export async function ethCall(
  rpcUrl: string,
  to: Address,
  data: `0x${string}`,
): Promise<{ ok: true; data: `0x${string}` } | { ok: false; error: string }> {
  const call = await rpcCall<string>(rpcUrl, "eth_call", [
    { to, data },
    "latest",
  ]);
  if (!call.ok) return call;
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "empty eth_call" };
  }
  return { ok: true, data: call.result as `0x${string}` };
}

export async function readPairCalls(
  rpcUrl: string,
  pair: Address,
  fields: readonly { name: string; data: `0x${string}` }[],
) {
  const calls = fields.map(({ data }) => ({ target: pair, allowFailure: true, callData: data }));
  const data = encodeFunctionData({
    abi: multicall3Abi, functionName: "aggregate3", args: [calls],
  });
  const batch = await ethCall(rpcUrl, pulsechain.contracts.multicall3.address, data);
  if (batch.ok) {
    try {
      const rows = decodeFunctionResult({
        abi: multicall3Abi, functionName: "aggregate3", data: batch.data,
      });
      if (rows.length === fields.length) {
        return rows.map((row, index) => row.success && row.returnData !== "0x"
          ? { ok: true as const, data: row.returnData }
          : { ok: false as const, error: `Pair read failed: ${fields[index].name}` });
      }
    } catch {
      // Some endpoints lack a usable Multicall3 response.
    }
  }
  return Promise.all(calls.map(({ callData }) => ethCall(rpcUrl, pair, callData)));
}
