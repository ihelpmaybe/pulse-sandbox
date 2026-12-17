/**
 * POWERCITY EARN (PLSX→PXDC) + FLEX (pHEX→HEXDC) — verified BorrowerOperations (Liquity fork).
 * Addresses: docs.powercity.io technical resources · Blockscout verified 2026-11-28.
 */
import {
  encodeFunctionData,
  erc20Abi,
  maxUint256,
  formatUnits,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import { HEX_TOKEN } from "./hexGlobal";

export const PLSX_TOKEN =
  "0x95B303987A60C71504D99Aa1b13B4DA07b0790ab" as const satisfies Address;

export type PowercityCdpProduct = "earn" | "flex";

export const PC_EARN = {
  label: "EARN",
  borrowerOperations: "0x9861Ad36e1FcF4AE780E438fd101CaB93e1039F1",
  troveManager: "0x118b7CF595F6476a18538EAF4Fbecbf594338B39",
  stabilityPool: "0x02E842db8d6C78D17cF8146009Fb864094d95319",
  stable: "0xeB6b7932Da20c6D7B3a899D5887d86dfB09A6408",
  stableSymbol: "PXDC",
  collateral: PLSX_TOKEN,
  collateralDecimals: 18,
  collateralSymbol: "PLSX",
  door: "https://earn.powercity.io",
} as const satisfies Record<string, string | number>;

export const PC_FLEX = {
  label: "FLEX",
  borrowerOperations: "0x5b8575BD870a06a88FD6a2E4C68A66b2F74628Cb",
  troveManager: "0xC2D0720721d48cE85e20Dc9E01B8449D7eDd14CE",
  stabilityPool: "0x271F576fD6DE465231320a0F9997ACb0C8b97e07",
  stable: "0x1FE0319440A672526916C232EAEe4808254Bdb00",
  stableSymbol: "HEXDC",
  collateral: HEX_TOKEN,
  collateralDecimals: 8,
  collateralSymbol: "pHEX",
  door: "https://flex.powercity.io",
} as const satisfies Record<string, string | number>;

export const PC_DEFAULT_MAX_FEE = parseUnits("0.01", 18);

const ZERO = "0x0000000000000000000000000000000000000000" as Address;

const borrowerAbi = [
  {
    type: "function",
    name: "openTrove",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_maxFeePercentage", type: "uint256" },
      { name: "_LUSDAmount", type: "uint256" },
      { name: "_PulseXAmount", type: "uint256" },
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "addColl",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "withdrawColl",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_collWithdrawal", type: "uint256" },
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "withdrawLUSD",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_maxFeePercentage", type: "uint256" },
      { name: "_LUSDAmount", type: "uint256" },
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "repayLUSD",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_amount", type: "uint256" },
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "closeTrove",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
] as const;

export function powercityProduct(product: PowercityCdpProduct) {
  return product === "earn" ? PC_EARN : PC_FLEX;
}

function parseToken(amount: string, symbol: string, decimals = 18): bigint | { error: string } {
  try {
    if (!/^\d*(?:\.\d*)?$/.test(amount.trim()) || (amount.trim().split(".")[1]?.length ?? 0) > decimals) {
      return { error: `Use up to ${decimals} decimal places for ${symbol}` };
    }
    const v = parseUnits(amount.trim(), decimals);
    if (v <= 0n || v > maxUint256) return { error: `${symbol} amount must be > 0 and fit uint256` };
    return v;
  } catch {
    return { error: `bad ${symbol} amount` };
  }
}

function approveStep(
  token: Address,
  spender: Address,
  amount: bigint,
  label: string,
): ClearSignPlan["steps"][0] {
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [spender, amount],
  });
  return { label, to: token, data: data as Hex, value: 0n };
}

export function preparePcOpenTrove(args: {
  product: PowercityCdpProduct;
  collHuman: string;
  borrowStable: string;
  maxFee?: bigint;
  upperHint?: Address;
  lowerHint?: Address;
}): ClearSignPlan | { error: string } {
  const pc = powercityProduct(args.product);
  const coll = parseToken(args.collHuman, pc.collateralSymbol, pc.collateralDecimals);
  if (typeof coll === "object") return coll;
  const debt = parseToken(args.borrowStable, pc.stableSymbol);
  if (typeof debt === "object") return debt;

  const data = encodeFunctionData({
    abi: borrowerAbi,
    functionName: "openTrove",
    args: [
      args.maxFee ?? PC_DEFAULT_MAX_FEE,
      debt,
      coll,
      args.upperHint ?? ZERO,
      args.lowerHint ?? ZERO,
    ],
  });

  return {
    id: `lend.powercity.${args.product}.open`,
    broadcastChainId: 369,
    title: `POWERCITY ${pc.label} · open trove`,
    steps: [
      approveStep(
        pc.collateral,
        pc.borrowerOperations,
        coll,
        `Approve ${pc.collateralSymbol} → BorrowerOps`,
      ),
      {
        label: `openTrove · ${args.collHuman} ${pc.collateralSymbol} · ${args.borrowStable} ${pc.stableSymbol}`,
        to: pc.borrowerOperations,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function preparePcAddColl(args: {
  product: PowercityCdpProduct;
  collHuman: string;
  upperHint?: Address;
  lowerHint?: Address;
}): ClearSignPlan | { error: string } {
  const pc = powercityProduct(args.product);
  const coll = parseToken(args.collHuman, pc.collateralSymbol, pc.collateralDecimals);
  if (typeof coll === "object") return coll;
  const data = encodeFunctionData({
    abi: borrowerAbi,
    functionName: "addColl",
    args: [args.upperHint ?? ZERO, args.lowerHint ?? ZERO, coll],
  });
  return {
    id: `lend.powercity.${args.product}.addColl`,
    broadcastChainId: 369,
    title: `POWERCITY ${pc.label} · add collateral`,
    steps: [
      approveStep(
        pc.collateral,
        pc.borrowerOperations,
        coll,
        `Approve ${pc.collateralSymbol} → BorrowerOps`,
      ),
      {
        label: `addColl ${args.collHuman} ${pc.collateralSymbol}`,
        to: pc.borrowerOperations,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function preparePcWithdrawStable(args: {
  product: PowercityCdpProduct;
  amountStable: string;
  maxFee?: bigint;
  upperHint?: Address;
  lowerHint?: Address;
}): ClearSignPlan | { error: string } {
  const pc = powercityProduct(args.product);
  const amount = parseToken(args.amountStable, pc.stableSymbol);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: borrowerAbi,
    functionName: "withdrawLUSD",
    args: [
      args.maxFee ?? PC_DEFAULT_MAX_FEE,
      amount,
      args.upperHint ?? ZERO,
      args.lowerHint ?? ZERO,
    ],
  });
  return {
    id: `lend.powercity.${args.product}.draw`,
    broadcastChainId: 369,
    title: `POWERCITY ${pc.label} · draw stable`,
    steps: [
      {
        label: `${pc.label} · borrow ${args.amountStable} ${pc.stableSymbol} · max fee ${formatUnits(args.maxFee ?? PC_DEFAULT_MAX_FEE, 16)}%`,
        to: pc.borrowerOperations,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function preparePcRepayStable(args: {
  product: PowercityCdpProduct;
  amountStable: string;
  upperHint?: Address;
  lowerHint?: Address;
}): ClearSignPlan | { error: string } {
  const pc = powercityProduct(args.product);
  const amount = parseToken(args.amountStable, pc.stableSymbol);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: borrowerAbi,
    functionName: "repayLUSD",
    args: [amount, args.upperHint ?? ZERO, args.lowerHint ?? ZERO],
  });
  return {
    id: `lend.powercity.${args.product}.repay`,
    broadcastChainId: 369,
    title: `POWERCITY ${pc.label} · repay stable`,
    steps: [
      approveStep(
        pc.stable,
        pc.borrowerOperations,
        amount,
        `Approve ${pc.stableSymbol} → BorrowerOps`,
      ),
      {
        label: `repayLUSD ${args.amountStable} ${pc.stableSymbol}`,
        to: pc.borrowerOperations,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function preparePcCloseTrove(
  product: PowercityCdpProduct,
): ClearSignPlan {
  const pc = powercityProduct(product);
  const data = encodeFunctionData({
    abi: borrowerAbi,
    functionName: "closeTrove",
  });
  const closeData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [pc.borrowerOperations, maxUint256],
  });
  return {
    id: `lend.powercity.${product}.close`,
    broadcastChainId: 369,
    title: `POWERCITY ${pc.label} · close trove`,
    steps: [
      {
        label: `Approve ${pc.stableSymbol} (close) → BorrowerOps`,
        to: pc.stable,
        data: closeData as Hex,
        value: 0n,
      },
      {
        label: "closeTrove",
        to: pc.borrowerOperations,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}