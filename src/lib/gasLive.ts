/** Read-only gas hints. Uses the same fair price the signer pays. */

import { readFairGasPrice } from "../chain/fairGasPrice";
import { formatPls } from "./ethBalance";

/** Simple ERC-20 transfer — display anchor. */
export const GAS_UNITS_SIMPLE = 65_000n;

export type GasLiveSnapshot =
  | {
      ok: true;
      gasPriceWei: bigint;
      gasPriceLabel: string;
      simpleCostWei: bigint;
      simpleCostLabel: string;
    }
  | { ok: false; error: string };

/** Pulse beat / gwei-scale label — shared with fee faces. */
export function formatGasPriceBeat(wei: bigint): string {
  const gwei = Number(wei) / 1e9;
  if (!Number.isFinite(gwei)) return "—";
  if (gwei >= 1000) return `${gwei.toLocaleString(undefined, { maximumFractionDigits: 0 })} beat`;
  if (gwei >= 1) return `${gwei.toFixed(2)} beat`;
  return `${gwei.toPrecision(3)} beat`;
}

export async function fetchGasLive(rpcUrl: string): Promise<GasLiveSnapshot> {
  try {
    const gasPriceWei = await readFairGasPrice(rpcUrl);
    if (gasPriceWei <= 0n) return { ok: false, error: "gas parse error" };
    const simpleCostWei = gasPriceWei * GAS_UNITS_SIMPLE;
    return {
      ok: true,
      gasPriceWei,
      gasPriceLabel: formatGasPriceBeat(gasPriceWei),
      simpleCostWei,
      simpleCostLabel: formatPls(simpleCostWei, 4),
    };
  } catch {
    return { ok: false, error: "gas parse error" };
  }
}