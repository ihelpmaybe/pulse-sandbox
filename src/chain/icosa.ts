/**
 * Icosa (ICSA) — PLSFusion staking token. Blockscout verified @ catalog ICSA.
 * High-value writes: icsa/hdrn stake start/end/add capital.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  erc20Abi,
  formatUnits,
  maxUint256,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import { HEDRON_CONTRACTS } from "./hedron";
import { preparedToPlan } from "./actions/preparedToPlan";
import { rpcCall } from "../lib/rpcCall";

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

/** ICSA and HDRN both have 9 decimals on-chain. */
const ICOSA_DECIMALS = 9;

function parseAmountWei(raw: string, label: string): bigint | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `${label} required` };
  try {
    const v =
      s.includes(".") && !s.startsWith("0x")
        ? parseUnits(s, ICOSA_DECIMALS)
        : BigInt(s);
    if (v <= 0n || v > maxUint256) {
      return { error: `${label}: must be > 0 and fit uint256` };
    }
    return v;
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

export function prepareIcosaStakeEnd(args?: {
  face?: string;
}): ClearSignPlan {
  const data = encodeFunctionData({
    abi: icosaWriteAbi,
    functionName: "icsaStakeEnd",
    args: [],
  });
  const who = args?.face?.trim() || "this wallet's ICSA stake";
  return {
    id: "stake.icosa.icsaEnd",
    title: "Icosa · icsaStakeEnd",
    steps: [
      {
        label: `icsaStakeEnd · ${who}`,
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

export function prepareIcosaHdrnStakeEnd(args?: {
  face?: string;
}): ClearSignPlan {
  const data = encodeFunctionData({
    abi: icosaWriteAbi,
    functionName: "hdrnStakeEnd",
    args: [],
  });
  const who = args?.face?.trim() || "this wallet's HDRN stake";
  return {
    id: "stake.icosa.hdrnEnd",
    title: "Icosa · hdrnStakeEnd",
    steps: [
      {
        label: `hdrnStakeEnd · ${who}`,
        to: ICOSA_CONTRACT,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

const stakeViewAbi = [
  {
    type: "function",
    name: "icsaStakes",
    stateMutability: "view",
    inputs: [{ name: "staker", type: "address" }],
    outputs: [
      { name: "stakedAmount", type: "uint256" },
      { name: "stakeShares", type: "uint256" },
      { name: "lockedDay", type: "uint256" },
      { name: "stakedDays", type: "uint256" },
      { name: "unlockedDay", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "hdrnStakes",
    stateMutability: "view",
    inputs: [{ name: "staker", type: "address" }],
    outputs: [
      { name: "stakedAmount", type: "uint256" },
      { name: "stakeShares", type: "uint256" },
      { name: "lockedDay", type: "uint256" },
      { name: "stakedDays", type: "uint256" },
      { name: "unlockedDay", type: "uint256" },
    ],
  },
] as const;

export type IcosaStakeFace =
  | { ok: true; none: true; lane: "icsa" | "hdrn" }
  | {
      ok: true;
      none: false;
      lane: "icsa" | "hdrn";
      amount: string;
      endDay: string;
      line: string;
    }
  | { ok: false; error: string };

async function fetchLaneStake(
  rpcUrl: string,
  owner: Address,
  lane: "icsa" | "hdrn",
): Promise<IcosaStakeFace> {
  const fn = lane === "icsa" ? "icsaStakes" : "hdrnStakes";
  const data = encodeFunctionData({
    abi: stakeViewAbi,
    functionName: fn,
    args: [owner],
  });
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: ICOSA_CONTRACT, data },
    "latest",
  ]);
  if (!call.ok) return { ok: false, error: call.error };
  if (!call.result || call.result === "0x") {
    return { ok: false, error: `empty ${fn}` };
  }
  try {
    const decoded = decodeFunctionResult({
      abi: stakeViewAbi,
      functionName: fn,
      data: call.result,
    }) as readonly [bigint, bigint, bigint, bigint, bigint];
    const [stakedAmount, , lockedDay, stakedDays] = decoded;
    if (stakedAmount === 0n) {
      return { ok: true, none: true, lane };
    }
    const endDay = (lockedDay + stakedDays).toString();
    const symbol = lane === "icsa" ? "ICSA" : "HDRN";
    const amount = formatUnits(stakedAmount, ICOSA_DECIMALS);
    const line = `${amount} ${symbol} · end day ${endDay}`;
    return { ok: true, none: false, lane, amount, endDay, line };
  } catch {
    return { ok: false, error: `${fn} decode failed` };
  }
}

/** hours-069 — this wallet's ICSA/HDRN stake from the contract */
export async function fetchIcosaStakeFace(
  rpcUrl: string,
  owner: Address,
  lane: "icsa" | "hdrn",
): Promise<IcosaStakeFace> {
  return fetchLaneStake(rpcUrl, owner, lane);
}