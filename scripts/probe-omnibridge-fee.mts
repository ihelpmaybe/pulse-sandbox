/**
 * OmniBridge fee manager probe — default (0x0) vs per-token slots (USDC, HEX).
 * Mirrors `src/chain/omnibridgeFees.ts` planning tokens.
 */
import { encodeFunctionData, decodeFunctionResult, keccak256, toBytes } from "viem";

const addr = "0xba86ca0aeca30247f9e2fd8736879997bcd01dc4";
const rpc = "https://pulsechain-rpc.publicnode.com";
const zero = "0x0000000000000000000000000000000000000000" as const;
const pulseUsdc = "0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07" as const;
const pulseHex = "0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39" as const;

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

const feeLabels = [
  "FOREIGN_TO_HOME_FEE",
  "HOME_TO_FOREIGN_FEE",
  "foreignToHomeFee",
  "homeToForeignFee",
] as const;

const tokenSlots: { slot: string; token: `0x${string}` }[] = [
  { slot: "default", token: zero },
  { slot: "pulse-usdc", token: pulseUsdc },
  { slot: "pulse-hex", token: pulseHex },
];

for (const label of feeLabels) {
  const ft = labelHash(label);
  for (const { slot, token } of tokenSlots) {
    const data = encodeFunctionData({
      abi,
      functionName: "getFee",
      args: [ft, token],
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
    console.log(label, slot, j.error?.message ?? decoded);
  }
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