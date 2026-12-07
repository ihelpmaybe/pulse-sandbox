import { decodeFunctionResult, encodeFunctionData, getAbiItem, getAddress } from "viem";
import { readFileSync } from "node:fs";

async function readEndpoint() {
  const port = Number(process.env.PULSE_DESK_PORT || 5179);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid desk port.");
  const desk = `http://127.0.0.1:${port}`;
  let response;
  try {
    response = await fetch(`${desk}/__sandbox/mcp-rpc`, {
      headers: { "x-desk-selection": "1" }, redirect: "error", signal: AbortSignal.timeout(2000),
    });
  } catch (error) {
    if (error.cause?.code === "ECONNREFUSED") return "http://127.0.0.1:8545";
    throw error;
  }
  if (!response.ok) throw new Error("Cannot read the desk RPC selection.");
  const { url } = await response.json();
  if (!url) throw new Error("Open the desk to select a PulseChain RPC.");
  return `${desk}/rpc-proxy?url=${encodeURIComponent(url)}`;
}

async function rpc(endpoint, method, params) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(10000),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`RPC returned HTTP ${response.status}.`);
  const reply = await response.json();
  if (reply.error || typeof reply.result !== "string") {
    throw new Error(reply.error?.message || `Invalid RPC response to ${method}.`);
  }
  return reply.result;
}

try {
  const raw = JSON.parse(readFileSync(0, "utf8"), (_key, value) => {
    if (typeof value === "number" && !Number.isSafeInteger(value)) {
      throw new Error("Pass large integers as decimal strings.");
    }
    return value;
  });
  for (const key of ["rpcUrl", "rpc_url", "endpoint", "url"]) {
    if (key in raw && raw[key] != null) {
      throw new Error(
        "RPC URL is desk-selected only. Change PulseChain RPC in the desk UI; agents cannot pass a remote URL.",
      );
    }
  }
  const { address, abi, method, args } = raw;
  const to = getAddress(address);
  const methods = abi.filter(item => item.type === "function" && item.name === method &&
    item.inputs?.length === args.length && ["view", "pure"].includes(item.stateMutability));
  if (!methods.length) throw new Error("No matching view or pure method in the supplied ABI.");
  const item = getAbiItem({ abi: methods, name: method, args });
  const call = { abi: [item], functionName: method };
  const data = encodeFunctionData({ ...call, args });
  const endpoint = await readEndpoint();
  if (BigInt(await rpc(endpoint, "eth_chainId", [])) !== 369n) throw new Error("Expected PulseChain (369).");
  const callData = await rpc(endpoint, "eth_call", [{ to, data }, "latest"]);
  const value = decodeFunctionResult({ ...call, data: callData });
  console.log(JSON.stringify({ chainId: 369, address: to, method, value: value ?? null },
    (_key, field) => typeof field === "bigint" ? field.toString() : field));
} catch (error) {
  console.error(error.shortMessage || error.message);
  process.exitCode = 1;
}
