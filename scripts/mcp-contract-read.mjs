import { decodeFunctionResult, encodeFunctionData, getAbiItem, getAddress } from "viem";
import { readFileSync } from "node:fs";

const endpoint = "http://127.0.0.1:8545";

async function rpc(method, params) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(10000),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`Local RPC returned HTTP ${response.status}.`);
  const reply = await response.json();
  if (reply.error || typeof reply.result !== "string") {
    throw new Error(reply.error?.message || `Invalid local RPC response to ${method}.`);
  }
  return reply.result;
}

try {
  const { address, abi, method, args } = JSON.parse(readFileSync(0, "utf8"), (_key, value) => {
    if (typeof value === "number" && !Number.isSafeInteger(value)) {
      throw new Error("Pass large integers as decimal strings.");
    }
    return value;
  });
  const to = getAddress(address);
  const methods = abi.filter(item => item.type === "function" && item.name === method &&
    item.inputs?.length === args.length && ["view", "pure"].includes(item.stateMutability));
  if (!methods.length) throw new Error("No matching view or pure method in the supplied ABI.");
  const item = getAbiItem({ abi: methods, name: method, args });
  const call = { abi: [item], functionName: method };
  const data = encodeFunctionData({ ...call, args });
  if (BigInt(await rpc("eth_chainId", [])) !== 369n) throw new Error("Expected local PulseChain (369).");
  const raw = await rpc("eth_call", [{ to, data }, "latest"]);
  const value = decodeFunctionResult({ ...call, data: raw });
  console.log(JSON.stringify({ chainId: 369, address: to, method, value: value ?? null },
    (_key, field) => typeof field === "bigint" ? field.toString() : field));
} catch (error) {
  console.error(error.shortMessage || error.message);
  process.exitCode = 1;
}
