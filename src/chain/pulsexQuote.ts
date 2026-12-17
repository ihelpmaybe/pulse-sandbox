/**
 * PulseX Router02 exact-in quote (getAmountsOut).
 */
import {
  encodeFunctionData,
  decodeFunctionResult,
  type Hex,
  type Address,
} from "viem";
import { gateQuote } from "../lib/polite";
import { rpcCall } from "../lib/rpcCall";
import type { CoinDef } from "../modules/coins";
import { PULSEX_V2_ROUTER, buildPath } from "./pulsexPath";
import { routerAbi } from "./pulsexRouterAbi";

export type QuoteOk = {
  ok: true;
  amountOut: bigint;
  path: Address[];
  amounts: bigint[];
};

export type QuoteErr = { ok: false; error: string };

/** Short RPC / viem failures for trade UI — no hex dumps. hours-040 */
export function plainPulsexQuoteError(raw: string): string {
  const msg = raw.trim();
  if (!msg) return "quote failed";
  const lower = msg.toLowerCase();
  if (
    lower.includes("failed to fetch") ||
    lower.includes("network") ||
    lower.includes("econnrefused") ||
    lower.includes("enotfound") ||
    lower.includes("rpc down") ||
    lower.includes("unreachable")
  )
    return "RPC down — desk endpoint unreachable";
  if (lower.includes("timeout") || lower.includes("timed out"))
    return "RPC timeout — retry";
  if (
    lower.includes("insufficient_liquidity") ||
    lower.includes("insufficient liquidity") ||
    lower.includes("insufficient_output") ||
    lower.includes("ds-math") ||
    lower.includes("reserve")
  )
    return "no liquidity — pool too thin for this size";
  if (
    lower.includes("execution reverted") ||
    lower.includes("revert") ||
    lower.includes("no pair") ||
    lower.includes("invalid path")
  )
    return "no route — no PulseX path for this pair";
  if (/0x[a-f0-9]{8,}/i.test(msg) && msg.length > 80)
    return "RPC quote failed";
  if (msg.length > 96) return `${msg.slice(0, 92)}…`;
  return msg;
}

export async function quoteExactIn(
  rpcUrl: string,
  tokenIn: CoinDef,
  tokenOut: CoinDef,
  amountIn: bigint,
): Promise<QuoteOk | QuoteErr> {
  const gated = gateQuote("pulsex");
  if (gated) return { ok: false, error: gated };
  if (amountIn <= 0n) return { ok: false, error: "amount must be > 0" };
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
    functionName: "getAmountsOut",
    args: [amountIn, path],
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
      functionName: "getAmountsOut",
      data: call.result,
    }) as readonly bigint[];
    const amountOut = amounts[amounts.length - 1];
    if (amountOut === undefined || amountOut <= 0n) {
      return { ok: false, error: "bad quote decode" };
    }
    return { ok: true, amountOut, path: [...path], amounts: [...amounts] };
  } catch (e) {
    return {
      ok: false,
      error: plainPulsexQuoteError(
        e instanceof Error ? e.message : "quote decode failed",
      ),
    };
  }
}