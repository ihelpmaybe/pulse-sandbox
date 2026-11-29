/** Read-only gas hints via eth_gasPrice on desk RPC. */

import { rpcCall } from "./rpcCall";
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

function formatGasPriceBeat(wei: bigint): string {
  const gwei = Number(wei) / 1e9;
  if (!Number.isFinite(gwei)) return "—";
  if (gwei >= 1000) return `${gwei.toLocaleString(undefined, { maximumFractionDigits: 0 })} beat`;
  if (gwei >= 1) return `${gwei.toFixed(2)} beat`;
  return `${gwei.toPrecision(3)} beat`;
}

export async function fetchGasLive(rpcUrl: string): Promise<GasLiveSnapshot> {
  const res = await rpcCall<string>(rpcUrl, "eth_gasPrice", []);
  if (!res.ok) return { ok: false, error: res.error };
  try {
    const gasPriceWei = BigInt(res.result);
    const simpleCostWei = gasPriceWei * GAS_UNITS_SIMPLE;
    return {
      ok: true,
      gasPriceWei,
      gasPriceLabel: formatGasPriceBeat(gasPriceWei),
      simpleCostWei,
      simpleCostLabel: `${formatPls(simpleCostWei, 4)} PLS`,
    };
  } catch {
    return { ok: false, error: "gas parse error" };
  }
}