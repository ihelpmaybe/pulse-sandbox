/**
 * PulseX Router02 exact-out — getAmountsIn quote + swapTokensForExact* calldata.
 */
import {
  encodeFunctionData,
  decodeFunctionResult,
  erc20Abi,
  type Hex,
  type Address,
} from "viem";
import { gateQuote } from "../lib/polite";
import { rpcCall } from "../lib/rpcCall";
import type { CoinDef } from "../modules/coins";
import { PULSEX_V2_ROUTER, buildPath, isNative } from "./pulsexPath";
import { plainPulsexQuoteError, type QuoteErr } from "./pulsexQuote";
import { routerAbi } from "./pulsexRouterAbi";
import type { PreparedSwap } from "./pulsexPrepareExactIn";

export type QuoteExactOutOk = {
  ok: true;
  amountIn: bigint;
  path: Address[];
  amounts: bigint[];
};

export async function quoteExactOut(
  rpcUrl: string,
  tokenIn: CoinDef,
  tokenOut: CoinDef,
  amountOut: bigint,
): Promise<QuoteExactOutOk | QuoteErr> {
  const gated = gateQuote("pulsex");
  if (gated) return { ok: false, error: gated };
  if (amountOut <= 0n) return { ok: false, error: "amount must be > 0" };
  let path: Address[];
  try {
    path = buildPath(tokenIn, tokenOut);
  } catch (e) {
    return {
      ok: false,
      error: plainPulsexQuoteError(
        e instanceof Error ? e.message : String(e),
      ),
    };
  }

  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: "getAmountsIn",
    args: [amountOut, path],
  });

  const call = await rpcCall<Hex>(
    rpcUrl,
    "eth_call",
    [{ to: PULSEX_V2_ROUTER, data }, "latest"],
    { user: true },
  );
  if (!call.ok) return { ok: false, error: plainPulsexQuoteError(call.error) };
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "no route — empty quote from Router02" };
  }

  try {
    const amounts = decodeFunctionResult({
      abi: routerAbi,
      functionName: "getAmountsIn",
      data: call.result,
    }) as readonly bigint[];
    const amountIn = amounts[0];
    if (amountIn === undefined || amountIn <= 0n) {
      return { ok: false, error: "bad quote decode" };
    }
    return { ok: true, amountIn, path: [...path], amounts: [...amounts] };
  } catch (e) {
    return {
      ok: false,
      error: plainPulsexQuoteError(
        e instanceof Error ? e.message : "quote decode failed",
      ),
    };
  }
}

export function maxExactOutInput(amountIn: bigint, slippageBps: number): bigint {
  const safeSlip = Number.isFinite(slippageBps) ? Math.floor(slippageBps) : 0;
  const slip = BigInt(Math.max(0, Math.min(10_000, safeSlip)));
  return amountIn + (amountIn * slip) / 10_000n;
}

export function prepareExactOutSwap(args: {
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountOut: bigint;
  amountIn: bigint;
  recipient: Address;
  slippageBps: number;
  deadlineSec?: number;
  router?: Address;
}): PreparedSwap {
  const { tokenIn, tokenOut, amountOut, amountIn, recipient, slippageBps } =
    args;
  const router = args.router ?? PULSEX_V2_ROUTER;
  const path = buildPath(tokenIn, tokenOut);
  const amountInMax = maxExactOutInput(amountIn, slippageBps);
  const deadlineVal =
    typeof args.deadlineSec === "number" && Number.isFinite(args.deadlineSec)
      ? Math.floor(args.deadlineSec)
      : Math.floor(Date.now() / 1000) + 20 * 60;
  const deadline = BigInt(Math.max(0, deadlineVal));

  const nativeIn = isNative(tokenIn);
  const nativeOut = isNative(tokenOut);

  if (nativeIn) {
    const data = encodeFunctionData({
      abi: routerAbi,
      functionName: "swapETHForExactTokens",
      args: [amountOut, path, recipient, deadline],
    });
    return {
      to: router,
      data,
      value: amountInMax,
      path,
      amountOutMin: 0n,
      amountInMax,
      needsApprove: false,
    };
  }

  if (nativeOut) {
    const data = encodeFunctionData({
      abi: routerAbi,
      functionName: "swapTokensForExactETH",
      args: [amountOut, amountInMax, path, recipient, deadline],
    });
    const approveData = encodeFunctionData({
      abi: erc20Abi,
      functionName: "approve",
      args: [router, amountInMax],
    });
    return {
      to: router,
      data,
      value: 0n,
      path,
      amountOutMin: 0n,
      amountInMax,
      needsApprove: true,
      approveTo: tokenIn.address as Address,
      approveData,
      tokenInAddress: tokenIn.address as Address,
    };
  }

  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: "swapTokensForExactTokens",
    args: [amountOut, amountInMax, path, recipient, deadline],
  });
  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [router, amountInMax],
  });
  return {
    to: router,
    data,
    value: 0n,
    path,
    amountOutMin: 0n,
    amountInMax,
    needsApprove: true,
    approveTo: tokenIn.address as Address,
    approveData,
    tokenInAddress: tokenIn.address as Address,
  };
}
