/**
 * Phiat (Aave v2 fork) — LendingPool + WETHGateway clear-sign prepares.
 * Pool proxy 0x2409…C668 (scan · LendingPool impl) · Gateway 0xABaB…77B4.
 * Note: protocol had an oracle incident 2026-08 — operator risk, not desk fiction.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  erc20Abi,
  maxUint256,
  parseEther,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import { WPLS } from "./pulsex";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import { rpcCall } from "../lib/rpcCall";

export const PHIAT_LENDING_POOL =
  "0x2409aF0251DCB89EE3Dee572629291f9B087c668" as const satisfies Address;

export const PHIAT_WETH_GATEWAY =
  "0xABaB0c99eC3FE4b5858Eb54eD18dEDCA223a77B4" as const satisfies Address;

export const PHIAT_ADDRESSES_PROVIDER =
  "0x746fE703B81EA56499C62A447d67183C850DcAcA" as const satisfies Address;

/** Interest rate mode: 1 = stable, 2 = variable (Aave v2). */
export const PHIAT_RATE_VARIABLE = 2n;

const poolAbi = [
  {
    type: "function",
    name: "deposit",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "onBehalfOf", type: "address" },
      { name: "referralCode", type: "uint16" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "withdraw",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "to", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "borrow",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "interestRateMode", type: "uint256" },
      { name: "referralCode", type: "uint16" },
      { name: "onBehalfOf", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "repay",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "rateMode", type: "uint256" },
      { name: "onBehalfOf", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "setUserUseReserveAsCollateral",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "useAsCollateral", type: "bool" },
    ],
    outputs: [],
  },
] as const;

const gatewayAbi = [
  {
    type: "function",
    name: "depositETH",
    stateMutability: "payable",
    inputs: [
      { name: "lendingPool", type: "address" },
      { name: "onBehalfOf", type: "address" },
      { name: "referralCode", type: "uint16" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "withdrawETH",
    stateMutability: "nonpayable",
    inputs: [
      { name: "lendingPool", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "to", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "borrowETH",
    stateMutability: "nonpayable",
    inputs: [
      { name: "lendingPool", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "interesRateMode", type: "uint256" },
      { name: "referralCode", type: "uint16" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "repayETH",
    stateMutability: "payable",
    inputs: [
      { name: "lendingPool", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "rateMode", type: "uint256" },
      { name: "onBehalfOf", type: "address" },
    ],
    outputs: [],
  },
] as const;

function parseAmt(
  amount: string,
  decimals: number,
): bigint | { error: string } {
  try {
    const v =
      decimals === 18
        ? parseEther(amount.trim())
        : parseUnits(amount.trim(), decimals);
    if (v <= 0n || v > maxUint256) return { error: "amount must be > 0 and fit uint256" };
    return v;
  } catch {
    return { error: "bad amount" };
  }
}

/** Supply PLS via WETHGateway.depositETH. */
export function preparePhiatDepositPls(args: {
  amountPls: string;
  onBehalfOf: Address;
}): ClearSignPlan | { error: string } {
  const value = parseAmt(args.amountPls, 18);
  if (typeof value === "object") return value;
  const data = encodeFunctionData({
    abi: gatewayAbi,
    functionName: "depositETH",
    args: [PHIAT_LENDING_POOL, args.onBehalfOf, 0],
  });
  return {
    id: "lend.phiat.depositPls",
    title: "Phiat · deposit PLS",
    steps: [
      {
        label: `depositETH ${args.amountPls} PLS`,
        to: PHIAT_WETH_GATEWAY,
        data: data as Hex,
        value,
      },
    ],
  };
}

/** Supply ERC-20: approve pool → deposit. */
export function preparePhiatDepositErc20(args: {
  asset: Address;
  symbol: string;
  decimals: number;
  amount: string;
  onBehalfOf: Address;
}): ClearSignPlan | { error: string } {
  const amount = parseAmt(args.amount, args.decimals);
  if (typeof amount === "object") return amount;
  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [PHIAT_LENDING_POOL, amount],
  });
  const depositData = encodeFunctionData({
    abi: poolAbi,
    functionName: "deposit",
    args: [args.asset, amount, args.onBehalfOf, 0],
  });
  return {
    id: "lend.phiat.deposit",
    title: `Phiat · deposit ${args.symbol}`,
    steps: [
      {
        label: `Approve ${args.symbol} → pool`,
        to: args.asset,
        data: approveData,
        value: 0n,
      },
      {
        label: `deposit ${args.amount} ${args.symbol}`,
        to: PHIAT_LENDING_POOL,
        data: depositData as Hex,
        value: 0n,
      },
    ],
  };
}

/** Withdraw PLS as ETH via WETHGateway.withdrawETH. */
export function preparePhiatWithdrawPls(args: {
  amountPls: string;
  to: Address;
}): ClearSignPlan | { error: string } {
  const amount = parseAmt(args.amountPls, 18);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: gatewayAbi,
    functionName: "withdrawETH",
    args: [PHIAT_LENDING_POOL, amount, args.to],
  });
  return {
    id: "lend.phiat.withdrawPls",
    title: "Phiat · withdraw PLS",
    steps: [
      {
        label: `withdrawETH ${args.amountPls} PLS`,
        to: PHIAT_WETH_GATEWAY,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function preparePhiatWithdrawErc20(args: {
  asset: Address;
  symbol: string;
  decimals: number;
  amount: string;
  to: Address;
}): ClearSignPlan | { error: string } {
  const amount = parseAmt(args.amount, args.decimals);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: poolAbi,
    functionName: "withdraw",
    args: [args.asset, amount, args.to],
  });
  return {
    id: "lend.phiat.withdraw",
    title: `Phiat · withdraw ${args.symbol}`,
    steps: [
      {
        label: `withdraw ${args.amount} ${args.symbol}`,
        to: PHIAT_LENDING_POOL,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

/** Borrow PLS as ETH via WETHGateway.borrowETH. */
export function preparePhiatBorrowPls(args: {
  amountPls: string;
}): ClearSignPlan | { error: string } {
  const amount = parseAmt(args.amountPls, 18);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: gatewayAbi,
    functionName: "borrowETH",
    args: [PHIAT_LENDING_POOL, amount, PHIAT_RATE_VARIABLE, 0],
  });
  return {
    id: "lend.phiat.borrowPls",
    title: "Phiat · borrow PLS",
    steps: [
      {
        label: `borrowETH ${args.amountPls} PLS (variable)`,
        to: PHIAT_WETH_GATEWAY,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function preparePhiatBorrowErc20(args: {
  asset: Address;
  symbol: string;
  decimals: number;
  amount: string;
  onBehalfOf: Address;
}): ClearSignPlan | { error: string } {
  const amount = parseAmt(args.amount, args.decimals);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: poolAbi,
    functionName: "borrow",
    args: [
      args.asset,
      amount,
      PHIAT_RATE_VARIABLE,
      0,
      args.onBehalfOf,
    ],
  });
  return {
    id: "lend.phiat.borrow",
    title: `Phiat · borrow ${args.symbol}`,
    steps: [
      {
        label: `borrow ${args.amount} ${args.symbol} (variable)`,
        to: PHIAT_LENDING_POOL,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

/** Repay PLS debt via WETHGateway.repayETH (payable). */
export function preparePhiatRepayPls(args: {
  amountPls: string;
  onBehalfOf: Address;
}): ClearSignPlan | { error: string } {
  const value = parseAmt(args.amountPls, 18);
  if (typeof value === "object") return value;
  const data = encodeFunctionData({
    abi: gatewayAbi,
    functionName: "repayETH",
    args: [PHIAT_LENDING_POOL, value, PHIAT_RATE_VARIABLE, args.onBehalfOf],
  });
  return {
    id: "lend.phiat.repayPls",
    title: "Phiat · repay PLS",
    steps: [
      {
        label: `repayETH ${args.amountPls} PLS`,
        to: PHIAT_WETH_GATEWAY,
        data: data as Hex,
        value,
      },
    ],
  };
}

export function preparePhiatRepayErc20(args: {
  asset: Address;
  symbol: string;
  decimals: number;
  amount: string;
  onBehalfOf: Address;
}): ClearSignPlan | { error: string } {
  const amount = parseAmt(args.amount, args.decimals);
  if (typeof amount === "object") return amount;
  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [PHIAT_LENDING_POOL, amount],
  });
  const repayData = encodeFunctionData({
    abi: poolAbi,
    functionName: "repay",
    args: [args.asset, amount, PHIAT_RATE_VARIABLE, args.onBehalfOf],
  });
  return {
    id: "lend.phiat.repay",
    title: `Phiat · repay ${args.symbol}`,
    steps: [
      {
        label: `Approve ${args.symbol} → pool`,
        to: args.asset,
        data: approveData,
        value: 0n,
      },
      {
        label: `repay ${args.amount} ${args.symbol}`,
        to: PHIAT_LENDING_POOL,
        data: repayData as Hex,
        value: 0n,
      },
    ],
  };
}

export function preparePhiatSetCollateral(args: {
  asset: Address;
  useAsCollateral: boolean;
}): ClearSignPlan {
  const data = encodeFunctionData({
    abi: poolAbi,
    functionName: "setUserUseReserveAsCollateral",
    args: [args.asset, args.useAsCollateral],
  });
  return {
    id: "lend.phiat.collateral",
    title: "Phiat · collateral flag",
    steps: [
      {
        label: `setUserUseReserveAsCollateral ${args.useAsCollateral}`,
        to: PHIAT_LENDING_POOL,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export { WPLS };

const accountAbi = [
  {
    type: "function",
    name: "getUserAccountData",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [
      { name: "totalCollateralETH", type: "uint256" },
      { name: "totalDebtETH", type: "uint256" },
      { name: "availableBorrowsETH", type: "uint256" },
      { name: "currentLiquidationThreshold", type: "uint256" },
      { name: "ltv", type: "uint256" },
      { name: "healthFactor", type: "uint256" },
    ],
  },
] as const;

export type PhiatAccountFace =
  | {
      ok: true;
      collWei: bigint;
      debtWei: bigint;
      availableBorrowsWei: bigint;
      healthFactor: bigint;
    }
  | { ok: false; error: string };

/** hours-065 — position before any sign */
export async function fetchPhiatAccount(
  rpcUrl: string,
  user: Address,
): Promise<PhiatAccountFace> {
  const data = encodeFunctionData({
    abi: accountAbi,
    functionName: "getUserAccountData",
    args: [user],
  });
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: PHIAT_LENDING_POOL, data },
    "latest",
  ]);
  if (!call.ok) return { ok: false, error: call.error };
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "empty getUserAccountData" };
  }
  try {
    const decoded = decodeFunctionResult({
      abi: accountAbi,
      functionName: "getUserAccountData",
      data: call.result,
    }) as readonly [bigint, bigint, bigint, bigint, bigint, bigint];
    return {
      ok: true,
      collWei: decoded[0],
      debtWei: decoded[1],
      availableBorrowsWei: decoded[2],
      healthFactor: decoded[5],
    };
  } catch {
    return { ok: false, error: "getUserAccountData decode failed" };
  }
}
