/**
 * Vouch liquid staking — UserDeposit proxy (verified impl on scan).
 * Addresses pinned from on-chain delegatecall traces + vault research 2026-11.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  parseEther,
  type Address,
  type Hex,
} from "viem";
import { rpcCall } from "../lib/rpcCall";

/** User-facing deposit pool (ERC1967 proxy). */
export const VOUCH_USER_DEPOSIT =
  "0x2D7Dcc5A1d90d08D484E38a4C99B8394daaF4B9e" as const satisfies Address;

/** vPLS LST receipt token. */
export const VOUCH_VPLS =
  "0x79BB3A0Ee435f957ce4f54eE8c3CFADc7278da0C" as const satisfies Address;

/** Queue + claim unstake (ERC1967 proxy → NetworkWithdraw impl). */
export const VOUCH_NETWORK_WITHDRAW =
  "0x1f082785ca889388ce523bf3de6781e40b99b060" as const satisfies Address;

const userDepositAbi = [
  {
    type: "function",
    name: "deposit",
    stateMutability: "payable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "depositEnabled",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "minDeposit",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "getRate",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

const networkWithdrawAbi = [
  {
    type: "function",
    name: "unstake",
    stateMutability: "nonpayable",
    inputs: [{ name: "_lsdTokenAmount", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "withdraw",
    stateMutability: "nonpayable",
    inputs: [{ name: "_withdrawalIndexList", type: "uint256[]" }],
    outputs: [],
  },
  {
    type: "function",
    name: "getUnclaimedWithdrawalsOfUser",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [{ name: "", type: "uint256[]" }],
  },
  {
    type: "function",
    name: "withdrawCycleSeconds",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

const vplsErc20Abi = [
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

export type VouchDepositPrepared = {
  to: Address;
  data: Hex;
  value: bigint;
  amountPls: bigint;
};

export function prepareVouchDeposit(
  amountPlsHuman: string,
): VouchDepositPrepared | { error: string } {
  let value: bigint;
  try {
    value = parseEther(amountPlsHuman.trim());
  } catch {
    return { error: "bad PLS amount" };
  }
  if (value <= 0n) return { error: "amount must be > 0" };
  const data = encodeFunctionData({
    abi: userDepositAbi,
    functionName: "deposit",
    args: [],
  });
  return {
    to: VOUCH_USER_DEPOSIT,
    data,
    value,
    amountPls: value,
  };
}

export async function readVouchDepositMeta(
  rpcUrl: string,
): Promise<
  | { ok: true; depositEnabled: boolean; minDepositWei: bigint; rate: bigint }
  | { ok: false; error: string }
> {
  const enabledData = encodeFunctionData({
    abi: userDepositAbi,
    functionName: "depositEnabled",
  });
  const minData = encodeFunctionData({
    abi: userDepositAbi,
    functionName: "minDeposit",
  });
  const rateData = encodeFunctionData({
    abi: userDepositAbi,
    functionName: "getRate",
  });

  const [en, min, rate] = await Promise.all([
    rpcCall<Hex>(rpcUrl, "eth_call", [
      { to: VOUCH_USER_DEPOSIT, data: enabledData },
      "latest",
    ]),
    rpcCall<Hex>(rpcUrl, "eth_call", [
      { to: VOUCH_USER_DEPOSIT, data: minData },
      "latest",
    ]),
    rpcCall<Hex>(rpcUrl, "eth_call", [
      { to: VOUCH_USER_DEPOSIT, data: rateData },
      "latest",
    ]),
  ]);

  if (!en.ok) return { ok: false, error: en.error };
  if (!min.ok) return { ok: false, error: min.error };
  if (!rate.ok) return { ok: false, error: rate.error };

  try {
    const depositEnabled = decodeFunctionResult({
      abi: userDepositAbi,
      functionName: "depositEnabled",
      data: en.result,
    }) as boolean;
    const minDepositWei = decodeFunctionResult({
      abi: userDepositAbi,
      functionName: "minDeposit",
      data: min.result,
    }) as bigint;
    const rateVal = decodeFunctionResult({
      abi: userDepositAbi,
      functionName: "getRate",
      data: rate.result,
    }) as bigint;
    return { ok: true, depositEnabled, minDepositWei, rate: rateVal };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "vouch meta decode",
    };
  }
}

export type VouchUnstakePrepared = {
  to: Address;
  data: Hex;
  value: bigint;
  amountVpls: bigint;
  approveTo: Address;
  approveData: Hex;
};

export function prepareVouchUnstake(
  amountVplsHuman: string,
): VouchUnstakePrepared | { error: string } {
  let amount: bigint;
  try {
    amount = parseEther(amountVplsHuman.trim());
  } catch {
    return { error: "bad vPLS amount" };
  }
  if (amount <= 0n) return { error: "amount must be > 0" };
  const data = encodeFunctionData({
    abi: networkWithdrawAbi,
    functionName: "unstake",
    args: [amount],
  });
  const approveData = encodeFunctionData({
    abi: vplsErc20Abi,
    functionName: "approve",
    args: [VOUCH_NETWORK_WITHDRAW, amount],
  });
  return {
    to: VOUCH_NETWORK_WITHDRAW,
    data,
    value: 0n,
    amountVpls: amount,
    approveTo: VOUCH_VPLS,
    approveData,
  };
}

export type VouchWithdrawPrepared = {
  to: Address;
  data: Hex;
  value: bigint;
  indices: number[];
};

export function prepareVouchWithdraw(
  indices: number[],
): VouchWithdrawPrepared | { error: string } {
  if (!indices.length) return { error: "need ≥1 withdraw index" };
  if (indices.some((i) => !Number.isInteger(i) || i < 0)) {
    return { error: "bad withdraw index" };
  }
  const data = encodeFunctionData({
    abi: networkWithdrawAbi,
    functionName: "withdraw",
    args: [indices.map((i) => BigInt(i))],
  });
  return {
    to: VOUCH_NETWORK_WITHDRAW,
    data,
    value: 0n,
    indices,
  };
}

export async function readVouchUnclaimedWithdrawals(
  rpcUrl: string,
  user: Address,
): Promise<
  | { ok: true; indices: number[]; cycleSeconds: bigint }
  | { ok: false; error: string }
> {
  const listData = encodeFunctionData({
    abi: networkWithdrawAbi,
    functionName: "getUnclaimedWithdrawalsOfUser",
    args: [user],
  });
  const cycleData = encodeFunctionData({
    abi: networkWithdrawAbi,
    functionName: "withdrawCycleSeconds",
  });
  const [listR, cycleR] = await Promise.all([
    rpcCall<Hex>(rpcUrl, "eth_call", [
      { to: VOUCH_NETWORK_WITHDRAW, data: listData },
      "latest",
    ]),
    rpcCall<Hex>(rpcUrl, "eth_call", [
      { to: VOUCH_NETWORK_WITHDRAW, data: cycleData },
      "latest",
    ]),
  ]);
  if (!listR.ok) return { ok: false, error: listR.error };
  if (!cycleR.ok) return { ok: false, error: cycleR.error };
  try {
    const raw = decodeFunctionResult({
      abi: networkWithdrawAbi,
      functionName: "getUnclaimedWithdrawalsOfUser",
      data: listR.result,
    }) as bigint[];
    const cycleSeconds = decodeFunctionResult({
      abi: networkWithdrawAbi,
      functionName: "withdrawCycleSeconds",
      data: cycleR.result,
    }) as bigint;
    return {
      ok: true,
      indices: raw.map((n) => Number(n)),
      cycleSeconds,
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "vouch withdraw decode",
    };
  }
}