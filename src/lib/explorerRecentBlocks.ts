import { coalesce, POLITE } from "./polite";
import { rpcCall } from "./rpcCall";

export type RecentBlockHashRow = {
  number: number;
  hash: string;
  short: string;
};

function shortHash(hash: string): string {
  const h = hash.trim();
  if (h.length < 14) return h;
  return `${h.slice(0, 8)}…${h.slice(-4)}`;
}

function blockNumHex(n: number): string {
  return `0x${n.toString(16)}`;
}

/** Latest N block hashes via rpc-proxy (coalesced; light). */
export async function fetchRecentBlockHashes(
  rpcUrl: string,
  latestNum: number,
  count = 3,
): Promise<RecentBlockHashRow[]> {
  if (!Number.isFinite(latestNum) || latestNum < 0) return [];
  const key = `explorer:recent-blocks:${latestNum}`;
  return coalesce(key, POLITE.rpcTtlMs, async () => {
    const nums = Array.from({ length: count }, (_, i) => latestNum - i).filter(
      (n) => n >= 0,
    );
    const rows: RecentBlockHashRow[] = [];
    for (const n of nums) {
      const block = await rpcCall<{ hash?: string }>(rpcUrl, "eth_getBlockByNumber", [
        blockNumHex(n),
        false,
      ]);
      const hash = block.ok ? block.result?.hash?.trim() : undefined;
      if (hash && /^0x[a-fA-F0-9]+$/.test(hash)) {
        rows.push({ number: n, hash, short: shortHash(hash) });
      }
    }
    return rows;
  });
}