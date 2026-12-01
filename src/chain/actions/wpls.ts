/** WPLS wrap / unwrap — ClearSignPlan builders. */
import { encodeFunctionData, parseEther, type Address, type Hex } from "viem";
import { WPLS } from "../pulsex";
import type { ClearSignPlan } from "../../lab/clearSignFlow";

const wplsAbi = [
  {
    type: "function",
    name: "deposit",
    stateMutability: "payable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "withdraw",
    stateMutability: "nonpayable",
    inputs: [{ name: "wad", type: "uint256" }],
    outputs: [],
  },
] as const;

export function prepareWrapPls(amountPls: string): ClearSignPlan | { error: string } {
  let value: bigint;
  try {
    value = parseEther(amountPls.trim());
  } catch {
    return { error: "bad PLS amount" };
  }
  if (value <= 0n) return { error: "amount must be > 0" };
  const data = encodeFunctionData({
    abi: wplsAbi,
    functionName: "deposit",
  });
  return {
    id: "wallet.wrapPls",
    title: "Wrap PLS → WPLS",
    steps: [
      {
        label: `WPLS.deposit ${amountPls.trim()} PLS`,
        to: WPLS,
        data,
        value,
      },
    ],
  };
}

export function prepareUnwrapWpls(
  amountWpls: string,
): ClearSignPlan | { error: string } {
  let wad: bigint;
  try {
    wad = parseEther(amountWpls.trim());
  } catch {
    return { error: "bad WPLS amount" };
  }
  if (wad <= 0n) return { error: "amount must be > 0" };
  const data = encodeFunctionData({
    abi: wplsAbi,
    functionName: "withdraw",
    args: [wad],
  });
  return {
    id: "wallet.unwrapWpls",
    title: "Unwrap WPLS → PLS",
    steps: [
      {
        label: `WPLS.withdraw ${amountWpls.trim()}`,
        to: WPLS,
        data,
        value: 0n,
      },
    ],
  };
}

export { WPLS };
export type { Hex, Address };
