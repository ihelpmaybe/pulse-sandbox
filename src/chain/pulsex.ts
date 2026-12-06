/**
 * Wrap official PulseX Router02 v2 — quote + calldata only.
 * Not a homemade AMM; paths hit the published router.
 */
import {
  encodeFunctionData,
  erc20Abi,
  type Hex,
  type Address,
} from "viem";
import { plainPulsexQuoteError } from "./pulsexQuote";
import { decodeUint256 } from "./decodeUint256";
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
  const allowance = decodeUint256(call.result);
  if (allowance === null) return { ok: false, error: "Invalid ERC-20 allowance response" };
  return { ok: true, allowance };
}
