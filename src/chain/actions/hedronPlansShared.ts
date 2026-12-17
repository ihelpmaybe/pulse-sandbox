import { getAddress, isAddress, maxUint256, type Address } from "viem";

export const hedronWriteAbi = [
  {
    type: "function",
    name: "mintNative",
    stateMutability: "nonpayable",
    inputs: [
      { name: "stakeIndex", type: "uint256" },
      { name: "stakeId", type: "uint40" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "mintInstanced",
    stateMutability: "nonpayable",
    inputs: [
      { name: "hsiIndex", type: "uint256" },
      { name: "hsiAddress", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "claimNative",
    stateMutability: "nonpayable",
    inputs: [
      { name: "stakeIndex", type: "uint256" },
      { name: "stakeId", type: "uint40" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "claimInstanced",
    stateMutability: "nonpayable",
    inputs: [
      { name: "hsiIndex", type: "uint256" },
      { name: "hsiAddress", type: "address" },
      { name: "hsiStarterAddress", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "loanPayment",
    stateMutability: "nonpayable",
    inputs: [
      { name: "hsiIndex", type: "uint256" },
      { name: "hsiAddress", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "loanPayoff",
    stateMutability: "nonpayable",
    inputs: [
      { name: "hsiIndex", type: "uint256" },
      { name: "hsiAddress", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "loanInstanced",
    stateMutability: "nonpayable",
    inputs: [
      { name: "hsiIndex", type: "uint256" },
      { name: "hsiAddress", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "loanLiquidate",
    stateMutability: "nonpayable",
    inputs: [
      { name: "owner", type: "address" },
      { name: "hsiIndex", type: "uint256" },
      { name: "hsiAddress", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "loanLiquidateBid",
    stateMutability: "nonpayable",
    inputs: [
      { name: "liquidationId", type: "uint256" },
      { name: "liquidationBid", type: "uint256" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "loanLiquidateExit",
    stateMutability: "nonpayable",
    inputs: [
      { name: "hsiIndex", type: "uint256" },
      { name: "liquidationId", type: "uint256" },
    ],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "proofOfBenevolence",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [],
  },
] as const;

export const hsimWriteAbi = [
  {
    type: "function",
    name: "hexStakeStart",
    stateMutability: "nonpayable",
    inputs: [
      { name: "amount", type: "uint256" },
      { name: "length", type: "uint256" },
    ],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "hexStakeEnd",
    stateMutability: "nonpayable",
    inputs: [
      { name: "hsiIndex", type: "uint256" },
      { name: "hsiAddress", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "hexStakeTokenize",
    stateMutability: "nonpayable",
    inputs: [
      { name: "hsiIndex", type: "uint256" },
      { name: "hsiAddress", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "hexStakeDetokenize",
    stateMutability: "nonpayable",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "hsiTransfer",
    stateMutability: "nonpayable",
    inputs: [
      { name: "currentHolder", type: "address" },
      { name: "hsiIndex", type: "uint256" },
      { name: "hsiAddress", type: "address" },
      { name: "newHolder", type: "address" },
    ],
    outputs: [],
  },
] as const;

export function parseUint(raw: string, label: string): bigint | { error: string } {
  const t = raw.trim();
  if (!/^\d+$/.test(t)) return { error: `bad ${label}` };
  const v = BigInt(t);
  if (v > maxUint256) return { error: `${label} exceeds uint256` };
  return v;
}

const UINT40_MAX = 0xff_ffff_ffff;

export function parseStakeId(raw: string): number | { error: string } {
  const t = raw.trim();
  if (!/^\d+$/.test(t)) return { error: "bad stake id (uint40)" };
  const n = Number(t);
  if (!Number.isSafeInteger(n) || n < 0 || n > UINT40_MAX) {
    return { error: "bad stake id (uint40)" };
  }
  return n;
}

export function parseHsiAddress(raw: string): Address | { error: string } {
  const s = raw.trim();
  if (!isAddress(s, { strict: false })) return { error: "bad HSI address" };
  try {
    return getAddress(s);
  } catch {
    return { error: "bad HSI address" };
  }
}