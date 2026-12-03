/**
 * PulseX Router02 swaps — ClearSignPlan builders (Action Kit).
 */
import { formatUnits, type Address } from "viem";
import type { ClearSignPlan } from "../../lab/clearSignFlow";
import type { CoinDef } from "../../modules/coins";
import {
  parseAmount,
  prepareExactInSwap,
  prepareExactOutSwap,
  PULSEX_V2_ROUTER,
} from "../pulsex";
import { preparedToPlan } from "./preparedToPlan";

function approvalLabel(symbol: string, router: Address = PULSEX_V2_ROUTER): string {
  const venue = router.toLowerCase() === PULSEX_V2_ROUTER.toLowerCase()
    ? "PulseX V2 Router02"
    : `custom router ${router}`;
  return `Approve ${symbol} for ${venue}`;
}

export function preparePulsexExactInPlan(args: {
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountInHuman: string;
  amountOut: bigint;
  recipient: Address;
  slippageBps: number;
  feeOnTransfer?: boolean;
  router?: Address;
}): ClearSignPlan | { error: string } {
  if (args.tokenIn.id === args.tokenOut.id) {
    return { error: "same token" };
  }
  const amountIn = parseAmount(args.amountInHuman, args.tokenIn.decimals);
  if (amountIn === null) return { error: "bad amount in" };
  if (amountIn <= 0n) return { error: "amount must be > 0" };
  if (args.amountOut <= 0n) return { error: "quoted output must be > 0" };

  let prepared;
  try {
    prepared = prepareExactInSwap({
      tokenIn: args.tokenIn,
      tokenOut: args.tokenOut,
      amountIn,
      amountOut: args.amountOut,
      recipient: args.recipient,
      slippageBps: args.slippageBps,
      feeOnTransfer: args.feeOnTransfer,
      router: args.router ?? PULSEX_V2_ROUTER,
    });
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "swap prepare failed",
    };
  }

  const fot = args.feeOnTransfer ? " · fee-on-transfer" : "";
  const minOut = formatUnits(
    args.amountOut - (args.amountOut * BigInt(Math.max(0, Math.min(10_000, args.slippageBps)))) / 10_000n,
    args.tokenOut.decimals,
  );
  const quotedOut = formatUnits(args.amountOut, args.tokenOut.decimals);
  /** hours-039 — sold, bought, minimum received match the quote */
  return preparedToPlan(
    args.feeOnTransfer ? "dex.pulsex.feeOnTransfer" : "dex.pulsex.swapExactIn",
    `PulseX exact-in · sell ${args.amountInHuman.trim()} ${args.tokenIn.symbol} → buy ≈ ${quotedOut} ${args.tokenOut.symbol} · min ${minOut} ${args.tokenOut.symbol}${fot}`,
    prepared,
    `swapExact*${args.feeOnTransfer ? "SupportingFeeOnTransfer" : ""} · sell ${args.amountInHuman.trim()} ${args.tokenIn.symbol} · min ${minOut} ${args.tokenOut.symbol}`,
    approvalLabel(args.tokenIn.symbol, args.router),
  );
}

export function preparePulsexExactOutPlan(args: {
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountOutHuman: string;
  amountIn: bigint;
  recipient: Address;
  slippageBps: number;
  router?: Address;
}): ClearSignPlan | { error: string } {
  const amountOut = parseAmount(args.amountOutHuman, args.tokenOut.decimals);
  if (amountOut === null) return { error: "bad amount out" };
  if (amountOut <= 0n) return { error: "amount must be > 0" };
  if (args.amountIn <= 0n) return { error: "quoted input must be > 0" };

  const prepared = prepareExactOutSwap({
    tokenIn: args.tokenIn,
    tokenOut: args.tokenOut,
    amountOut,
    amountIn: args.amountIn,
    recipient: args.recipient,
    slippageBps: args.slippageBps,
    router: args.router ?? PULSEX_V2_ROUTER,
  });

  const inFace = formatUnits(args.amountIn, args.tokenIn.decimals);
  /** hours-035 — clear-sign matches receive amount; quote is the sell side */
  return preparedToPlan(
    "dex.pulsex.exactOut",
    `PulseX exact-out · receive ${args.amountOutHuman.trim()} ${args.tokenOut.symbol} · sell ≤ ${inFace} ${args.tokenIn.symbol}`,
    prepared,
    `swapTokensForExact* · want ${args.amountOutHuman.trim()} ${args.tokenOut.symbol}`,
    approvalLabel(args.tokenIn.symbol, args.router),
  );
}
