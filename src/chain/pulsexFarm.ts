/**
 * PulseX MasterChef (INC farms) — deposit / withdraw / harvest / emergency.
 * Address: Cryptospecting T1 / PulseChain docs · 0xB2Ca4A66…02d4
 */
import {
  encodeFunctionData,
  erc20Abi,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";

export const PULSEX_MASTERCHEF =
  "0xB2Ca4A66d3e57a5a9A12043B6bAD28249fE302d4" as const satisfies Address;

const chefAbi = [
  {
    type: "function",
    name: "deposit",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_pid", type: "uint256" },
      { name: "_amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "withdraw",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_pid", type: "uint256" },
      { name: "_amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "emergencyWithdraw",
    stateMutability: "nonpayable",
    inputs: [{ name: "_pid", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "poolLength",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "poolInfo",
    stateMutability: "view",
    inputs: [{ name: "", type: "uint256" }],
    outputs: [
      { name: "lpToken", type: "address" },
      { name: "allocPoint", type: "uint256" },
      { name: "lastRewardTime", type: "uint256" },
      { name: "accIncPerShare", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "userInfo",
    stateMutability: "view",
    inputs: [
      { name: "", type: "uint256" },
      { name: "", type: "address" },
    ],
    outputs: [
      { name: "amount", type: "uint256" },
      { name: "rewardDebt", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "pendingInc",
    stateMutability: "view",
    inputs: [
      { name: "_pid", type: "uint256" },
      { name: "_user", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

function parsePid(raw: string): number | { error: string } {
  const n = Number(raw.trim());
  if (!/^\d+$/.test(raw.trim()) || !Number.isSafeInteger(n)) return { error: "bad pool id" };
  return n;
}

function parseLp(amount: string): bigint | { error: string } {
  try {
    if (!/^(?:\d+(?:\.\d{0,18})?|\.\d{1,18})$/.test(amount.trim())) return { error: "bad LP amount" };
    const v = parseUnits(amount.trim(), 18);
    if (v < 0n) return { error: "bad LP amount" };
    return v;
  } catch {
    return { error: "bad LP amount" };
  }
}

/** deposit: approve LP → MasterChef, then deposit(pid, amount). amount 0 = harvest. */
/** eth_call smoke — non-empty poolLength() selector. */
export function encodeMasterChefPoolLength(): { to: Address; data: Hex } {
  return {
    to: PULSEX_MASTERCHEF,
    data: encodeFunctionData({
      abi: chefAbi,
      functionName: "poolLength",
      args: [],
    }) as Hex,
  };
}

export function prepareFarmDeposit(args: {
  pid: string;
  lpToken: Address;
  amountLp: string;
}): ClearSignPlan | { error: string } {
  const pid = parsePid(args.pid);
  if (typeof pid === "object") return pid;
  const amount = parseLp(args.amountLp);
  if (typeof amount === "object") return amount;

  const steps = [];
  if (amount > 0n) {
    steps.push({
      label: `Approve LP → MasterChef`,
      to: args.lpToken,
      data: encodeFunctionData({
        abi: erc20Abi,
        functionName: "approve",
        args: [PULSEX_MASTERCHEF, amount],
      }),
      value: 0n,
    });
  }
  steps.push({
    label:
      amount === 0n
        ? `harvest pid ${pid}`
        : `deposit pid ${pid} · ${args.amountLp} LP`,
    to: PULSEX_MASTERCHEF,
    data: encodeFunctionData({
      abi: chefAbi,
      functionName: "deposit",
      args: [BigInt(pid), amount],
    }) as Hex,
    value: 0n,
  });

  return {
    id: amount === 0n ? "dex.pulsex.farm.harvest" : "dex.pulsex.farm.deposit",
    title: amount === 0n ? "PulseX farm harvest" : "PulseX farm deposit",
    broadcastChainId: 369,
    steps,
  };
}

export function prepareFarmWithdraw(args: {
  pid: string;
  amountLp: string;
}): ClearSignPlan | { error: string } {
  const pid = parsePid(args.pid);
  if (typeof pid === "object") return pid;
  const amount = parseLp(args.amountLp);
  if (typeof amount === "object") return amount;
  if (amount <= 0n) return { error: "amount must be > 0 (or use emergency)" };

  return {
    id: "dex.pulsex.farm.withdraw",
    broadcastChainId: 369,
    title: "PulseX farm withdraw",
    steps: [
      {
        label: `PulseX MasterChef · withdraw ${args.amountLp.trim()} LP from pool ${pid} to your wallet`,
        to: PULSEX_MASTERCHEF,
        data: encodeFunctionData({
          abi: chefAbi,
          functionName: "withdraw",
          args: [BigInt(pid), amount],
        }) as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareFarmEmergency(args: {
  pid: string;
}): ClearSignPlan | { error: string } {
  const pid = parsePid(args.pid);
  if (typeof pid === "object") return pid;
  return {
    id: "dex.pulsex.farm.emergency",
    broadcastChainId: 369,
    title: "PulseX farm emergencyWithdraw",
    steps: [
      {
        label: `PulseX MasterChef · emergency withdraw all staked LP from pool ${pid} · forfeits pending farm rewards`,
        to: PULSEX_MASTERCHEF,
        data: encodeFunctionData({
          abi: chefAbi,
          functionName: "emergencyWithdraw",
          args: [BigInt(pid)],
        }) as Hex,
        value: 0n,
      },
    ],
  };
}

export { chefAbi };
