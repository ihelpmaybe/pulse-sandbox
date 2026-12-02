/**
 * POWERCITY TroveManager liquidation — liquidate / liquidateTroves (verified ABI).
 */
import {
  encodeFunctionData,
  isAddress,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import {
  type PowercityCdpProduct,
  powercityProduct,
} from "./powercityCdp";

const troveManagerLiquidateAbi = [
  {
    type: "function",
    name: "liquidate",
    stateMutability: "nonpayable",
    inputs: [{ name: "_borrower", type: "address" }],
    outputs: [],
  },
  {
    type: "function",
    name: "liquidateTroves",
    stateMutability: "nonpayable",
    inputs: [{ name: "_n", type: "uint256" }],
    outputs: [],
  },
] as const;

export function preparePcLiquidate(args: {
  product: PowercityCdpProduct;
  borrower: string;
}): ClearSignPlan | { error: string } {
  const pc = powercityProduct(args.product);
  const borrower = args.borrower.trim();
  if (!isAddress(borrower)) return { error: "bad borrower address" };
  const data = encodeFunctionData({
    abi: troveManagerLiquidateAbi,
    functionName: "liquidate",
    args: [borrower as Address],
  });
  return {
    id: `lend.powercity.${args.product}.liquidate`,
    title: `POWERCITY ${pc.label} · liquidate ${borrower}`,
    steps: [
      {
        label: `liquidate borrower ${borrower}`,
        to: pc.troveManager,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function preparePcLiquidateTroves(args: {
  product: PowercityCdpProduct;
  count: string;
}): ClearSignPlan | { error: string } {
  const pc = powercityProduct(args.product);
  let n: bigint;
  try {
    n = parseUnits(args.count.trim(), 0);
    if (n <= 0n) return { error: "count must be > 0" };
  } catch {
    return { error: "bad trove count" };
  }
  const data = encodeFunctionData({
    abi: troveManagerLiquidateAbi,
    functionName: "liquidateTroves",
    args: [n],
  });
  return {
    id: `lend.powercity.${args.product}.liquidateBatch`,
    title: `POWERCITY ${pc.label} · liquidate troves`,
    steps: [
      {
        label: `liquidateTroves n=${args.count}`,
        to: pc.troveManager,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}