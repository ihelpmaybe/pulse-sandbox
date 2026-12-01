/**
 * Legacy gas price for signing.
 * Some RPCs return eth_gasPrice far above the block base fee
 * (Pulse testnet v4 quotes 2,000,000 gwei while blocks clear at ~5 gwei).
 * Paying the quote would spend the whole test bag on one deploy.
 */
import type { Hex } from "viem";
import { rpcCall } from "../lib/rpcCall";

/** Recent Pulse testnet inclusions were around this. Not a chain-wide minimum. */
const FLOOR_WEI = 5_000_000_000n;

export function capAbsurdGasPrice(
  quoted: bigint,
  baseFee: bigint | null,
): bigint {
  if (baseFee == null) {
    return quoted > FLOOR_WEI * 20n ? FLOOR_WEI : quoted;
  }
  const floor = baseFee * 2n > FLOOR_WEI ? baseFee * 2n : FLOOR_WEI;
  if (quoted > floor * 20n) return floor;
  if (quoted < baseFee) return baseFee;
  return quoted;
}

export async function readFairGasPrice(rpcUrl: string): Promise<bigint> {
  const [priceRes, blockRes] = await Promise.all([
    rpcCall<Hex>(rpcUrl, "eth_gasPrice", [], {
      user: true,
      bypassCache: true,
    }),
    rpcCall<{ baseFeePerGas?: Hex } | null>(
      rpcUrl,
      "eth_getBlockByNumber",
      ["latest", false],
      { user: true, bypassCache: true },
    ),
  ]);
  if (!priceRes.ok) return FLOOR_WEI;
  let quoted: bigint;
  try {
    quoted = BigInt(priceRes.result);
  } catch {
    return FLOOR_WEI;
  }
  let base: bigint | null = null;
  if (blockRes.ok && blockRes.result?.baseFeePerGas) {
    try {
      base = BigInt(blockRes.result.baseFeePerGas);
    } catch {
      base = null;
    }
  }
  const price = capAbsurdGasPrice(quoted, base);
  return price > 0n ? price : FLOOR_WEI;
}
