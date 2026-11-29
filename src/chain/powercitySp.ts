/**
 * POWERCITY Stability Pool — provideToSP / withdrawFromSP / withdrawETHGainToTrove.
 * SP addresses from TroveManager.stabilityPool() on PulseChain (Blockscout 2026-11-28).
 */
import { encodeFunctionData, erc20Abi, parseUnits, type Address, type Hex } from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import {
  type PowercityCdpProduct,
  powercityProduct,
} from "./powercityCdp";

const ZERO = "0x0000000000000000000000000000000000000000" as Address;

const stabilityPoolAbi = [
  {
    type: "function",
    name: "provideToSP",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_amount", type: "uint256" },
      { name: "_frontEndTag", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "withdrawFromSP",
    stateMutability: "nonpayable",
    inputs: [{ name: "_amount", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "withdrawETHGainToTrove",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
    outputs: [],
  },
] as const;

function parseStable(amount: string, symbol: string): bigint | { error: string } {
  try {
    const v = parseUnits(amount.trim(), 18);
    if (v <= 0n) return { error: `${symbol} amount must be > 0` };
    return v;
  } catch {
    return { error: `bad ${symbol} amount` };
  }
}

export function preparePcSpDeposit(args: {
  product: PowercityCdpProduct;
  amountStable: string;
  frontEndTag?: Address;
}): ClearSignPlan | { error: string } {
  const pc = powercityProduct(args.product);
  const amount = parseStable(args.amountStable, pc.stableSymbol);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: stabilityPoolAbi,
    functionName: "provideToSP",
    args: [amount, args.frontEndTag ?? ZERO],
  });
  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [pc.stabilityPool, amount],
  });
  return {
    id: `lend.powercity.${args.product}.sp.deposit`,
    title: `POWERCITY ${pc.label} · Stability Pool deposit`,
    steps: [
      {
        label: `Approve ${pc.stableSymbol} → Stability Pool`,
        to: pc.stable,
        data: approveData as Hex,
        value: 0n,
      },
      {
        label: `provideToSP ${args.amountStable} ${pc.stableSymbol}`,
        to: pc.stabilityPool,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function preparePcSpWithdraw(args: {
  product: PowercityCdpProduct;
  amountStable: string;
}): ClearSignPlan | { error: string } {
  const pc = powercityProduct(args.product);
  const amount = parseStable(args.amountStable, pc.stableSymbol);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: stabilityPoolAbi,
    functionName: "withdrawFromSP",
    args: [amount],
  });
  return {
    id: `lend.powercity.${args.product}.sp.withdraw`,
    title: `POWERCITY ${pc.label} · Stability Pool withdraw`,
    steps: [
      {
        label: `withdrawFromSP ${args.amountStable} ${pc.stableSymbol}`,
        to: pc.stabilityPool,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function preparePcSpClaimCollGain(args: {
  product: PowercityCdpProduct;
  upperHint?: Address;
  lowerHint?: Address;
}): ClearSignPlan {
  const pc = powercityProduct(args.product);
  const data = encodeFunctionData({
    abi: stabilityPoolAbi,
    functionName: "withdrawETHGainToTrove",
    args: [args.upperHint ?? ZERO, args.lowerHint ?? ZERO],
  });
  return {
    id: `lend.powercity.${args.product}.sp.claimColl`,
    title: `POWERCITY ${pc.label} · claim SP collateral gain`,
    steps: [
      {
        label: "withdrawETHGainToTrove (hints default 0)",
        to: pc.stabilityPool,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}