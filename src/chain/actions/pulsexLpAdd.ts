/**
 * PulseX LP add — ClearSign Action Kit.
 */
import type { Address } from "viem";
import type { ClearSignPlan } from "../../lab/clearSignFlow";
import type { CoinDef } from "../../modules/coins";
import { prepareAddLiquidity, prepareAddLiquidityETH } from "../pulsexLp";
import { preparedToPlan } from "./preparedToPlan";

export function preparePulsexAddEthPlan(args: {
  token: CoinDef;
  amountTokenDesired: bigint;
  amountEthDesired: bigint;
  recipient: Address;
  slippageBps: number;
  tokenSymbol: string;
  ethHuman: string;
}): ClearSignPlan {
  const prepared = prepareAddLiquidityETH({
    token: args.token,
    amountTokenDesired: args.amountTokenDesired,
    amountEthDesired: args.amountEthDesired,
    recipient: args.recipient,
    slippageBps: args.slippageBps,
  });
  return preparedToPlan(
    "dex.pulsex.lp.addEth",
    `Add LP · PLS + ${args.tokenSymbol}`,
    prepared,
    `addLiquidityETH · PLS + ${args.tokenSymbol}`,
    `Approve ${args.tokenSymbol} for Router02`,
  );
}

export function preparePulsexAddPairPlan(args: {
  tokenA: CoinDef;
  tokenB: CoinDef;
  amountADesired: bigint;
  amountBDesired: bigint;
  recipient: Address;
  slippageBps: number;
}): ClearSignPlan {
  const prepared = prepareAddLiquidity({
    tokenA: args.tokenA,
    tokenB: args.tokenB,
    amountADesired: args.amountADesired,
    amountBDesired: args.amountBDesired,
    recipient: args.recipient,
    slippageBps: args.slippageBps,
  });
  return preparedToPlan(
    "dex.pulsex.lp.addPair",
    `Add LP · ${args.tokenA.symbol}/${args.tokenB.symbol}`,
    prepared,
    `addLiquidity · ${args.tokenA.symbol} + ${args.tokenB.symbol}`,
  );
}