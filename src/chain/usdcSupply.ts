/**
 * Bridged USDC on Pulse — ERC-20 totalSupply via rpcCall.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  erc20Abi,
  formatUnits,
  type Address,
  type Hex,
} from "viem";
import { coalesce, POLITE } from "../lib/polite";
import { rpcCall } from "../lib/rpcCall";

export const BRIDGED_USDC =
  "0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07" as const satisfies Address;

export type UsdcSupplyFace =
  | { ok: true; raw: bigint; formatted: string; compact: string }
  | { ok: false; error: string };

function compactSupply(human: string): string {
  const n = Number.parseFloat(human);
  if (!Number.isFinite(n)) return human;
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return human;
}

export async function fetchBridgedUsdcTotalSupply(
  rpcUrl: string,
): Promise<UsdcSupplyFace> {
  return coalesce(`usdc-supply:${rpcUrl}`, POLITE.watchPollMs, () =>
    fetchBridgedUsdcTotalSupplyUncached(rpcUrl),
  );
}

async function fetchBridgedUsdcTotalSupplyUncached(
  rpcUrl: string,
): Promise<UsdcSupplyFace> {
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "totalSupply",
    args: [],
  });
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: BRIDGED_USDC, data },
    "latest",
  ]);
  if (!call.ok) return call;
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "empty totalSupply" };
  }
  try {
    const raw = decodeFunctionResult({
      abi: erc20Abi,
      functionName: "totalSupply",
      data: call.result,
    }) as bigint;
    const formatted = formatUnits(raw, 6);
    return {
      ok: true,
      raw,
      formatted,
      compact: compactSupply(formatted),
    };
  } catch {
    return { ok: false, error: "totalSupply decode failed" };
  }
}