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
  const fees = await readFairTxFees(rpcUrl);
  if (fees.kind === "eip1559") return fees.maxFeePerGas;
  return fees.gasPrice;
}

export type FairTxFees =
  | { kind: "legacy"; gasPrice: bigint }
  | {
      kind: "eip1559";
      maxFeePerGas: bigint;
      maxPriorityFeePerGas: bigint;
    };

const TIP_FLOOR = 1_500_000_000n; // 1.5 gwei

/** Prefer EIP-1559 when the head block exposes baseFeePerGas. */
export async function readFairTxFees(rpcUrl: string): Promise<FairTxFees> {
  const [priceRes, tipRes, blockRes] = await Promise.all([
    rpcCall<Hex>(rpcUrl, "eth_gasPrice", [], {
      user: true,
      bypassCache: true,
    }),
    rpcCall<Hex>(rpcUrl, "eth_maxPriorityFeePerGas", [], {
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

  let quoted = FLOOR_WEI;
  if (priceRes.ok) {
    try {
      quoted = BigInt(priceRes.result);
    } catch {
      quoted = FLOOR_WEI;
    }
  }

  let base: bigint | null = null;
  if (blockRes.ok && blockRes.result?.baseFeePerGas) {
    try {
      base = BigInt(blockRes.result.baseFeePerGas);
    } catch {
      base = null;
    }
  }

  if (base != null && base > 0n) {
    let tip = TIP_FLOOR;
    if (tipRes.ok) {
      try {
        const rawTip = BigInt(tipRes.result);
        if (rawTip > 0n) tip = rawTip > TIP_FLOOR * 20n ? TIP_FLOOR : rawTip;
      } catch {
        /* keep floor */
      }
    }
    const maxFee = capAbsurdGasPrice(base * 2n + tip, base);
    const maxFeePerGas = maxFee > 0n ? maxFee : FLOOR_WEI;
    const maxPriorityFeePerGas = tip > maxFeePerGas ? maxFeePerGas : tip;
    return {
      kind: "eip1559",
      maxFeePerGas,
      maxPriorityFeePerGas,
    };
  }

  const price = capAbsurdGasPrice(quoted, null);
  return { kind: "legacy", gasPrice: price > 0n ? price : FLOOR_WEI };
}
