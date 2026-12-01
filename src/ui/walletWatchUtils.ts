import { getAddress, isAddress } from "viem";
import { formatUnits } from "../lib/tokenBalances";
import type { BlockscoutTokenTransferRow } from "../lib/blockscout";

export function isWatchAddr(s: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(s.trim());
}

/** Mixed-case EIP-55 mismatch only — all-lower / all-upper OK. */
export function overrideChecksumWarn(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  if (!isWatchAddr(s)) {
    if (s.startsWith("0x") && s.length > 2) return "not a valid address";
    return null;
  }
  if (!isAddress(s, { strict: false })) return "not a valid address";
  const hasUpper = /[A-F]/.test(s);
  const hasLower = /[a-f]/.test(s);
  if (!hasUpper || !hasLower) return null;
  try {
    if (getAddress(s) !== s) return "checksum mismatch";
  } catch {
    return "checksum mismatch";
  }
  return null;
}

export function xferRowKey(x: BlockscoutTokenTransferRow): string {
  return `${x.hash}:${x.tokenAddress}:${x.direction}`;
}

export function fmtWatchBal(raw: bigint, decimals: number): string {
  const n = Number(formatUnits(raw, decimals));
  if (!Number.isFinite(n)) return formatUnits(raw, decimals);
  if (n === 0) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000)
    return n.toLocaleString(undefined, { maximumFractionDigits: 0 });
  if (n >= 1)
    return n.toLocaleString(undefined, { maximumFractionDigits: 4 });
  return n.toPrecision(3);
}
