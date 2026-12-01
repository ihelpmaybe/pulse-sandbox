import { encodeFunctionData, decodeFunctionResult, toFunctionSelector } from "viem";

const addr = "0xc5CcE8D7AAcFDa82111bC8896Eb0F8f49888d171";
const rpcs = [
  "https://pulsechain-rpc.publicnode.com",
  "https://rpc.pulsechain.com",
  "https://rpc.pulsechainrpc.com",
];

async function call(rpc: string, data: `0x${string}`) {
  const r = await fetch(rpc, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_call",
      params: [{ to: addr, data }, "latest"],
    }),
  });
  return (await r.json()) as { result?: string; error?: { message?: string } };
}

const candidates = [
  "protocolFee()",
  "PROTOCOL_FEE()",
  "getProtocolFee()",
  "fee()",
  "buyerFee()",
  "serviceFee()",
] as const;

for (const sig of candidates) {
  const sel = toFunctionSelector(sig);
  for (const rpc of rpcs) {
    const j = await call(rpc, sel);
    if (j.result && j.result !== "0x") {
      console.log(sig, rpc.split("/")[2], j.result);
    } else if (!j.error?.message?.includes("reverted")) {
      console.log(sig, rpc.split("/")[2], j.error?.message ?? "empty");
    }
  }
}

const abi = [
  {
    type: "function",
    name: "protocolFee",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
] as const;
const data = encodeFunctionData({ abi, functionName: "protocolFee", args: [] });
console.log("encoded selector", data.slice(0, 10));
for (const rpc of rpcs) {
  const j = await call(rpc, data);
  let out = j.error?.message ?? j.result;
  if (j.result && j.result !== "0x") {
    try {
      out = String(decodeFunctionResult({ abi, functionName: "protocolFee", data: j.result }));
    } catch {
      /* hex */
    }
  }
  console.log("protocolFee abi", rpc.split("/")[2], out);
}