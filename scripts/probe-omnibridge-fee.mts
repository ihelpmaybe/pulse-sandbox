import { encodeFunctionData, decodeFunctionResult, keccak256, toBytes } from "viem";

const addr = "0xba86ca0aeca30247f9e2fd8736879997bcd01dc4";
const rpc = "https://pulsechain-rpc.publicnode.com";
const zero = "0x0000000000000000000000000000000000000000" as const;

async function call(data: `0x${string}`) {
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

const abi = [
  {
    type: "function",
    name: "getFee",
    stateMutability: "view",
    inputs: [
      { name: "_feeType", type: "bytes32" },
      { name: "_token", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
] as const;

function labelHash(label: string): `0x${string}` {
  return keccak256(toBytes(label));
}

for (const label of [
  "FOREIGN_TO_HOME_FEE",
  "HOME_TO_FOREIGN_FEE",
  "foreignToHomeFee",
  "homeToForeignFee",
]) {
  const ft = labelHash(label);
  const data = encodeFunctionData({
    abi,
    functionName: "getFee",
    args: [ft, zero],
  });
  const j = await call(data);
  let decoded = j.result;
  if (j.result && j.result !== "0x") {
    try {
      decoded = String(
        decodeFunctionResult({ abi, functionName: "getFee", data: j.result }),
      );
    } catch {
      /* keep hex */
    }
  }
  console.log(label, j.error?.message ?? decoded);
}

const provAbi = [
  {
    type: "function",
    name: "protocolFee",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
] as const;
const prov = "0xc5CcE8D7AAcFDa82111bC8896Eb0F8f49888d171";
const pd = encodeFunctionData({ abi: provAbi, functionName: "protocolFee", args: [] });
const pj = await call(pd);
console.log(
  "protocolFee",
  pj.error?.message ??
    decodeFunctionResult({ abi: provAbi, functionName: "protocolFee", data: pj.result! }),
);