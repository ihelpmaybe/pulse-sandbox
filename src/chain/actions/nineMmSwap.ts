/**
 * 9mm V2/V3 swaps — ClearSignPlan builders (Action Kit).
 */
import type { Address, Hex } from "viem";
import type { ClearSignPlan } from "../../lab/clearSignFlow";
import type { CoinDef } from "../../modules/coins";
import {
  prepareNineMmV2ExactInSwap,
  prepareNineMmV3ExactInSwap,
} from "../nineMm";
import { preparedToPlan } from "./preparedToPlan";

export function prepareNineMmV2ExactInPlan(args: {
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountIn: bigint;
  amountOut: bigint;
  recipient: Address;
  slippageBps: number;
}): ClearSignPlan {
  const prepared = prepareNineMmV2ExactInSwap(args);
  return preparedToPlan(
    "dex.9mm.v2.swap",
    `9mm V2 · ${args.tokenIn.symbol} → ${args.tokenOut.symbol}`,
    prepared,
    `swapExact* · ${args.tokenIn.symbol} → ${args.tokenOut.symbol}`,
    `Approve ${args.tokenIn.symbol} for 9mm V2`,
  );
}

export function prepareNineMmV3ExactInPlan(args: {
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountIn: bigint;
  amountOut: bigint;
  recipient: Address;
  slippageBps: number;
  v3PathHex: Hex;
}): ClearSignPlan {
  const prepared = prepareNineMmV3ExactInSwap(args);
  return preparedToPlan(
    "dex.9mm.v3.swap",
    `9mm V3 · ${args.tokenIn.symbol} → ${args.tokenOut.symbol}`,
    prepared,
    `exactInput · ${args.tokenIn.symbol} → ${args.tokenOut.symbol}`,
    `Approve ${args.tokenIn.symbol} for 9mm V3`,
  );
}