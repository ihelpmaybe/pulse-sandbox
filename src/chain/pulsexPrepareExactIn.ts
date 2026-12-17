/**
 * PulseX Router02 exact-in (+ fee-on-transfer) swap calldata.
 */
import { encodeFunctionData, erc20Abi, type Address, type Hex } from "viem";
import type { CoinDef } from "../modules/coins";
import { PULSEX_V2_ROUTER, buildPath, isNative } from "./pulsexPath";
import { routerAbi } from "./pulsexRouterAbi";

export type PreparedSwap = {
  to: Address;
  data: Hex;
  value: bigint;
  path: Address[];
  amountOutMin: bigint;
  /** Exact-out only — slippage-inflated input cap (approve / msg.value). */
  amountInMax?: bigint;
  needsApprove: boolean;
  approveTo?: Address;
  approveData?: Hex;
  tokenInAddress?: Address;
  /** ERC20 allowance spender (defaults to `to` when omitted). */
  approvalSpender?: Address;
  route?: "v2" | "v3";
};

export function prepareExactInSwap(args: {
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountIn: bigint;
  amountOut: bigint;
  recipient: Address;
  slippageBps: number;
  deadlineSec?: number;
  /** Defaults to PulseX Router02 · pass 9mm V2 router for that venue */
  router?: Address;
  /** Router02 fee-on-transfer tokens — exact-in only */
  feeOnTransfer?: boolean;
}): PreparedSwap {
  const { tokenIn, tokenOut, amountIn, amountOut, recipient, slippageBps } = args;
  const feeOnTransfer = args.feeOnTransfer === true;
  const router = args.router ?? PULSEX_V2_ROUTER;
  const path = buildPath(tokenIn, tokenOut);
  const safeSlip = Number.isFinite(slippageBps) ? Math.floor(slippageBps) : 0;
  const slip = BigInt(Math.max(0, Math.min(10_000, safeSlip)));
  const amountOutMin = amountOut - (amountOut * slip) / 10_000n;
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
      functionName: feeOnTransfer
        ? "swapExactETHForTokensSupportingFeeOnTransferTokens"
        : "swapExactETHForTokens",
      args: [amountOutMin, path, recipient, deadline],
    });
    return {
      to: router,
      data,
      value: amountIn,
      path,
      amountOutMin,
      needsApprove: false,
    };
  }

  if (nativeOut) {
    const data = encodeFunctionData({
      abi: routerAbi,
      functionName: feeOnTransfer
        ? "swapExactTokensForETHSupportingFeeOnTransferTokens"
        : "swapExactTokensForETH",
      args: [amountIn, amountOutMin, path, recipient, deadline],
    });
    const approveData = encodeFunctionData({
      abi: erc20Abi,
      functionName: "approve",
      args: [router, amountIn],
    });
    return {
      to: router,
      data,
      value: 0n,
      path,
      amountOutMin,
      needsApprove: true,
      approveTo: tokenIn.address as Address,
      approveData,
      tokenInAddress: tokenIn.address as Address,
    };
  }

  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: feeOnTransfer
      ? "swapExactTokensForTokensSupportingFeeOnTransferTokens"
      : "swapExactTokensForTokens",
    args: [amountIn, amountOutMin, path, recipient, deadline],
  });
  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [router, amountIn],
  });
  return {
    to: router,
    data,
    value: 0n,
    path,
    amountOutMin,
    needsApprove: true,
    approveTo: tokenIn.address as Address,
    approveData,
    tokenInAddress: tokenIn.address as Address,
  };
}