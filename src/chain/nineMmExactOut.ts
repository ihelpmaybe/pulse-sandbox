/**
 * 9mm V2 Router exact-out — getAmountsIn quote + swapTokensForExact* calldata.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  type Address,
  type Hex,
} from "viem";
import { gateQuote } from "../lib/polite";
import { rpcCall } from "../lib/rpcCall";
import type { CoinDef } from "../modules/coins";
import { WPLS, buildPath, prepareExactOutSwap, type PreparedSwap } from "./pulsex";
import { NINE_MM_V2_ROUTER } from "./nineMm";

const v2ExactOutAbi = [
  {
    type: "function",
    name: "getAmountsIn",
    stateMutability: "view",
    inputs: [
      { name: "amountOut", type: "uint256" },
      { name: "path", type: "address[]" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
] as const;

export type NineMmV2ExactOutOk = {
  ok: true;
  amountIn: bigint;
  route: "v2";
  hint: string;
  pathV2: Address[];
  amounts: bigint[];
};

export type NineMmV2ExactOutErr = { ok: false; error: string };

function pathHint(path: Address[]): string {
  return path
    .map((p) => (p.toLowerCase() === WPLS.toLowerCase() ? "WPLS" : `${p.slice(0, 6)}…`))
    .join("→");
}

/** On-chain exact-out quote on 9mm V2 Router (getAmountsIn). */
export async function quoteNineMmV2ExactOut(
  rpcUrl: string,
  tokenIn: CoinDef,
  tokenOut: CoinDef,
  amountOut: bigint,
): Promise<NineMmV2ExactOutOk | NineMmV2ExactOutErr> {
  const gated = gateQuote("9mm");
  if (gated) return { ok: false, error: gated };
  if (amountOut <= 0n) return { ok: false, error: "amount must be > 0" };

  let pathV2: Address[];
  try {
    pathV2 = buildPath(tokenIn, tokenOut);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }

  const data = encodeFunctionData({
    abi: v2ExactOutAbi,
    functionName: "getAmountsIn",
    args: [amountOut, pathV2],
  });
  const call = await rpcCall<Hex>(
    rpcUrl,
    "eth_call",
    [{ to: NINE_MM_V2_ROUTER, data }, "latest"],
    { user: true },
  );
  if (!call.ok) return { ok: false, error: call.error };
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "no 9mm V2 exact-out route" };
  }

  try {
    const amounts = decodeFunctionResult({
      abi: v2ExactOutAbi,
      functionName: "getAmountsIn",
      data: call.result,
    }) as readonly bigint[];
    const amountIn = amounts[0];
    if (amountIn === undefined || amountIn <= 0n) {
      return { ok: false, error: "bad 9mm V2 exact-out quote decode" };
    }
    return {
      ok: true,
      amountIn,
      route: "v2",
      hint: `v2 exact-out · ${pathHint(pathV2)}`,
      pathV2,
      amounts: [...amounts],
    };
  } catch {
    return { ok: false, error: "9mm V2 exact-out decode failed" };
  }
}

/** Clear-sign exact-out swap calldata for 9mm V2 Router. */
export function prepareNineMmV2ExactOutSwap(args: {
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountOut: bigint;
  amountIn: bigint;
  recipient: Address;
  slippageBps: number;
  deadlineSec?: number;
}): PreparedSwap {
  const prepared = prepareExactOutSwap({ ...args, router: NINE_MM_V2_ROUTER });
  return {
    ...prepared,
    approvalSpender: NINE_MM_V2_ROUTER,
    route: "v2",
  };
}
