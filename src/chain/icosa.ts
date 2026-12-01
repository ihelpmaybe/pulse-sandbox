/**
 * Icosa (ICSA) — PLSFusion staking token. Blockscout verified @ catalog ICSA.
 * High-value writes: icsa/hdrn stake start/end/add capital.
 */
import {
  encodeFunctionData,
  erc20Abi,
  maxUint256,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import { HEDRON_CONTRACTS } from "./hedron";
import { preparedToPlan } from "./actions/preparedToPlan";

export const ICOSA_CONTRACT =
  "0xfc4913214444aF5c715cc9F7b52655e788A569ed" as const satisfies Address;

/** Blockscout dig 2026-11-28 */
export const ICOSA_WRITES = [
  "icsaStakeStart",
  "icsaStakeAddCapital",
  "icsaStakeEnd",
  "hdrnStakeStart",
  "hdrnStakeAddCapital",
  "hdrnStakeEnd",
  "nftStakeStart",
  "nftStakeEnd",
  "hexStakeSell",
  "injectSeedLiquidity",
  "approve",
  "transfer",
  "transferFrom",
] as const;

const icosaWriteAbi = [
  {
    type: "function",
    name: "icsaStakeStart",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "icsaStakeAddCapital",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "icsaStakeEnd",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [
      { type: "uint256" },
      { type: "uint256" },
      { type: "uint256" },
      { type: "uint256" },
      { type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "hdrnStakeStart",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "hdrnStakeAddCapital",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "hdrnStakeEnd",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [
      { type: "uint256" },
      { type: "uint256" },
      { type: "uint256" },
    ],
  },
] as const;

function parseAmountWei(raw: string, label: string): bigint | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `${label} required` };
  try {
    if (s.includes(".") && !s.startsWith("0x")) {
      return parseUnits(s, 18);
    }
    return BigInt(s);
  } catch {
    return { error: `${label}: bad amount` };
  }
}

function hdrnApproveStep() {
  return encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [ICOSA_CONTRACT, maxUint256],
  }) as Hex;
}

export function prepareIcosaStakeStart(args: {
  amountHuman: string;
}): ClearSignPlan | { error: string } {
  const amount = parseAmountWei(args.amountHuman, "ICSA");
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: icosaWriteAbi,
    functionName: "icsaStakeStart",
    args: [amount],
  });
  return {
    id: "stake.icosa.icsaStart",
    title: "Icosa · icsaStakeStart",
    steps: [
      {
        label: `icsaStakeStart · ${args.amountHuman.trim()} ICSA`,
        to: ICOSA_CONTRACT,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareIcosaStakeAddCapital(args: {
  amountHuman: string;
}): ClearSignPlan | { error: string } {
  const amount = parseAmountWei(args.amountHuman, "ICSA");
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: icosaWriteAbi,
    functionName: "icsaStakeAddCapital",
    args: [amount],
  });
  return {
    id: "stake.icosa.icsaAddCapital",
    title: "Icosa · icsaStakeAddCapital",
    steps: [
      {
        label: `icsaStakeAddCapital · ${args.amountHuman.trim()} ICSA`,
        to: ICOSA_CONTRACT,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareIcosaStakeEnd(): ClearSignPlan {
  const data = encodeFunctionData({
    abi: icosaWriteAbi,
    functionName: "icsaStakeEnd",
    args: [],
  });
  return {
    id: "stake.icosa.icsaEnd",
    title: "Icosa · icsaStakeEnd",
    steps: [
      {
        label: "icsaStakeEnd",
        to: ICOSA_CONTRACT,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareIcosaHdrnStakeStart(args: {
  amountHuman: string;
}): ClearSignPlan | { error: string } {
  const amount = parseAmountWei(args.amountHuman, "HDRN");
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: icosaWriteAbi,
    functionName: "hdrnStakeStart",
    args: [amount],
  });
  return preparedToPlan(
    "stake.icosa.hdrnStart",
    "Icosa · hdrnStakeStart",
    {
      to: ICOSA_CONTRACT,
      data: data as Hex,
      value: 0n,
      needsApprove: true,
      approveTo: HEDRON_CONTRACTS.hedron,
      approveData: hdrnApproveStep(),
    },
    `hdrnStakeStart · ${args.amountHuman.trim()} HDRN`,
    "Approve HDRN for Icosa",
  );
}

export function prepareIcosaHdrnStakeAddCapital(args: {
  amountHuman: string;
}): ClearSignPlan | { error: string } {
  const amount = parseAmountWei(args.amountHuman, "HDRN");
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: icosaWriteAbi,
    functionName: "hdrnStakeAddCapital",
    args: [amount],
  });
  return preparedToPlan(
    "stake.icosa.hdrnAddCapital",
    "Icosa · hdrnStakeAddCapital",
    {
      to: ICOSA_CONTRACT,
      data: data as Hex,
      value: 0n,
      needsApprove: true,
      approveTo: HEDRON_CONTRACTS.hedron,
      approveData: hdrnApproveStep(),
    },
    `hdrnStakeAddCapital · ${args.amountHuman.trim()} HDRN`,
    "Approve HDRN for Icosa",
  );
}

export function prepareIcosaHdrnStakeEnd(): ClearSignPlan {
  const data = encodeFunctionData({
    abi: icosaWriteAbi,
    functionName: "hdrnStakeEnd",
    args: [],
  });
  return {
    id: "stake.icosa.hdrnEnd",
    title: "Icosa · hdrnStakeEnd",
    steps: [
      {
        label: "hdrnStakeEnd",
        to: ICOSA_CONTRACT,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}