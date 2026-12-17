/**
 * 9mm V2/V3 swaps — ClearSignPlan builders (Action Kit).
 */
import { formatUnits, type Address, type Hex } from "viem";
import type { ClearSignPlan } from "../../lab/clearSignFlow";
import type { CoinDef } from "../../modules/coins";
import {
  parseAmount,
  prepareNineMmV2ExactInSwap,
  prepareNineMmV2ExactOutSwap,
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

export function prepareNineMmV2ExactOutPlan(args: {
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountOutHuman: string;
  amountIn: bigint;
  recipient: Address;
  slippageBps: number;
}): ClearSignPlan | { error: string } {
  if (args.tokenIn.id === args.tokenOut.id) return { error: "same token" };
  const amountOut = parseAmount(args.amountOutHuman, args.tokenOut.decimals);
  if (amountOut === null || amountOut <= 0n) return { error: "bad amount out" };
  if (args.amountIn <= 0n) return { error: "quoted input must be > 0" };

  let prepared;
  try {
    prepared = prepareNineMmV2ExactOutSwap({
      tokenIn: args.tokenIn,
      tokenOut: args.tokenOut,
      amountOut,
      amountIn: args.amountIn,
      recipient: args.recipient,
      slippageBps: args.slippageBps,
    });
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "swap prepare failed",
    };
  }

  const maxInFace = formatUnits(
    prepared.amountInMax ?? args.amountIn,
    args.tokenIn.decimals,
  );
  return preparedToPlan(
    "dex.9mm.v2.exactOut",
    `9mm V2 exact-out · receive ${args.amountOutHuman.trim()} ${args.tokenOut.symbol} · sell ≤ ${maxInFace} ${args.tokenIn.symbol}`,
    prepared,
    `swapTokensForExact* · want ${args.amountOutHuman.trim()} ${args.tokenOut.symbol} · max ${maxInFace} ${args.tokenIn.symbol}`,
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