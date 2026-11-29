/**
 * Wrap official PulseX Router02 v2 — quote + calldata only.
 * Not a homemade AMM; paths hit the published router.
 */
import {
  encodeFunctionData,
  decodeFunctionResult,
  erc20Abi,
  type Hex,
  type Address,
} from "viem";
import { plainPulsexQuoteError } from "./pulsexQuote";
import { rpcCall } from "../lib/rpcCall";

export {
  PULSEX_V2_ROUTER,
  WPLS,
  tradeableCoins,
  isNative,
  pathToken,
  buildPath,
  parseAmount,
  formatUnits,
} from "./pulsexPath";

export {
  quoteExactIn,
  plainPulsexQuoteError,
  type QuoteOk,
  type QuoteErr,
} from "./pulsexQuote";

export {
  prepareExactInSwap,
  type PreparedSwap,
} from "./pulsexPrepareExactIn";

export {
  quoteExactOut,
  prepareExactOutSwap,
  type QuoteExactOutOk,
} from "./pulsexExactOut";

export async function readAllowance(
  rpcUrl: string,
  token: Address,
  owner: Address,
  spender: Address,
): Promise<{ ok: true; allowance: bigint } | { ok: false; error: string }> {
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "allowance",
    args: [owner, spender],
  });
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [{ to: token, data }, "latest"]);
  if (!call.ok) return { ok: false, error: plainPulsexQuoteError(call.error) };
  try {
    const allowance = decodeFunctionResult({
      abi: erc20Abi,
      functionName: "allowance",
      data: call.result,
    }) as bigint;
    return { ok: true, allowance };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "allowance decode",
    };
  }
}