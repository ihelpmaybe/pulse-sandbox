/**
 * PulseChain Blockscout (public, no API key).
 * Base verified: api.scan.pulsechain.com — v1 balance + v2 tx filter.
 */

import { formatPls } from "./ethBalance";
import { cacheGet, cacheSet, coalesce, POLITE, politeFetch } from "./polite";

/** Etherscan-style module root (balance, etc.). */
export const PULSE_BLOCKSCOUT_API = "https://api.scan.pulsechain.com/api";

const FETCH_MS = 12_000;

export type BlockscoutTxRow = {
  hash: string;
  short: string;
  timestamp?: string;
  outcome: string;
};

export type BlockscoutTokenTransferRow = {
  hash: string;
  short: string;
  symbol: string;
  amountLabel: string;
  direction: "in" | "out";
  tokenAddress: string;
  /** Counterparty: sender on inbound, recipient on outbound. */
  counterparty: string;
  /** Tiny inbound — classic dust / address-poison bait. Do not copy as To. */
  dustSuspect: boolean;
};

export type BlockscoutDeskSnapshot =
  | {
      ok: true;
      balanceWei: bigint;
      balanceLabel: string;
      balanceError?: string;
      txCountLabel: string;
      txError?: string;
      txs: BlockscoutTxRow[];
      tokenTransfers: BlockscoutTokenTransferRow[];
      tokenTransferCountLabel: string;
      tokenTransferHasMore: boolean;
      tokenTransferError?: string;
    }
  | { ok: false; error: string };

type EtherscanBalance = {
  status?: string;
  message?: string;
  result?: string;
};

type V2Tx = {
  hash?: string;
  timestamp?: string | null;
  status?: string | null;
  result?: string | null;
};

function txOutcome({ status, result }: V2Tx): string {
  if (result === "Dropped/Replaced") return "Dropped or replaced";
  if (result === "Replaced") return "Replaced";
  if (status === "error") return "Failed";
  if (status === "ok") return "Succeeded";
  if (result === "Pending") return "Pending";
  return "Status unknown";
}

type V2TxPage = {
  items?: V2Tx[];
  next_page_params?: unknown;
};

type EtherscanTokenTx = {
  status?: string;
  message?: string;
  result?:
    | {
        hash?: string;
        from?: string;
        to?: string;
        value?: string;
        tokenSymbol?: string;
        tokenDecimal?: string;
        contractAddress?: string;
      }[]
    | string;
};

/** Default face count for token xfers (page 1). */
export const TOKEN_TX_FACE_LIMIT = 6;

/** Item 32: ERC-721/1155-style tokentx rows are dropped in parse (no NFT module here). */
function isLikelyNftTokenTx(t: {
  value?: string;
  tokenDecimal?: string;
}): boolean {
  const dec = Number(t.tokenDecimal);
  if (!Number.isFinite(dec) || dec !== 0) return false;
  try {
    return BigInt(t.value ?? "0") <= 1n;
  } catch {
    return false;
  }
}

type JsonFetch =
  | { ok: true; data: unknown }
  | { ok: false; error: string; status?: number };

async function getJson(url: string): Promise<JsonFetch> {
  try {
    const r = await politeFetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(FETCH_MS),
    });
    if (!r.ok) {
      return { ok: false, error: `HTTP ${r.status}`, status: r.status };
    }
    return { ok: true, data: (await r.json()) as unknown };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "fetch failed",
    };
  }
}

function v2TxUrl(addr: string): string {
  const filter = encodeURIComponent(`from=${addr}|to=${addr}`);
  return `${PULSE_BLOCKSCOUT_API}/v2/transactions?filter=${filter}`;
}

function v2TxFallbackUrl(addr: string): string {
  return `${PULSE_BLOCKSCOUT_API}/v2/addresses/${encodeURIComponent(addr)}/transactions`;
}

export function shortTxHash(hash: string): string {
  const h = hash.trim();
  if (h.length < 14) return h;
  return `${h.slice(0, 8)}…${h.slice(-6)}`;
}

/** hours-084 — no symbol → short address, never a generic TOKEN */
export function tokenFaceSymbol(
  symbol: string | undefined | null,
  contractAddress: string | undefined | null,
): string {
  const s = symbol?.trim() ?? "";
  if (s && s.toUpperCase() !== "TOKEN") return s;
  const a = (contractAddress ?? "").trim();
  if (/^0x[a-fA-F0-9]{40}$/.test(a)) {
    return `${a.slice(0, 6)}…${a.slice(-4)}`;
  }
  return "unknown";
}

function txCountLabel(items: { hash?: string }[], hasMore: boolean): string {
  const n = items.length;
  if (n === 0) return "0 txs (scan)";
  if (hasMore) return `${n}+ txs (scan)`;
  return `${n} txs (scan)`;
}

function xferCountLabel(n: number, hasMore: boolean): string {
  if (n === 0) return "0 token xfers";
  if (hasMore) return `${n}+ token xfers`;
  return `${n} token xfers`;
}

/** Heuristic: inbound with human amount &lt; 0.01 of token → dust/poison bait. */
export function isDustLikeInbound(
  direction: "in" | "out",
  valueRaw: string,
  decimals: number,
): boolean {
  if (direction !== "in") return false;
  try {
    const v = BigInt(valueRaw);
    if (v === 0n) return true;
    const base = 10n ** BigInt(Math.max(0, decimals));
    /* &lt; 0.01 token units */
    return v * 100n < base;
  } catch {
    return false;
  }
}

function fmtTokenAmount(raw: string, decimals: number): string {
  try {
    const v = BigInt(raw);
    const base = 10n ** BigInt(Math.max(0, decimals));
    const whole = v / base;
    const frac = v % base;
    if (whole >= 10_000n) {
      return `${whole.toLocaleString()}`;
    }
    const fracStr = frac.toString().padStart(decimals, "0").slice(0, 4).replace(/0+$/, "");
    return fracStr ? `${whole}.${fracStr}` : whole.toString();
  } catch {
    return raw;
  }
}

async function fetchBlockscoutTokenTransfersUncached(
  address: string,
  limit: number,
  page: number,
): Promise<{
  rows: BlockscoutTokenTransferRow[];
  countLabel: string;
  hasMore: boolean;
  error?: string;
}> {
  const addr = address.trim().toLowerCase();
  const url = `${PULSE_BLOCKSCOUT_API}?module=account&action=tokentx&address=${encodeURIComponent(addr)}&page=${page}&offset=${limit + 1}&sort=desc`;
  const res = await getJson(url);
  if (!res.ok) {
    return {
      rows: [],
      countLabel: "token xfers unavailable",
      hasMore: false,
      error: `tokentx: ${res.error}`,
    };
  }
  const j = res.data as EtherscanTokenTx;
  const raw = j?.result;
  if (!Array.isArray(raw) || j?.status !== "1") {
    return { rows: [], countLabel: xferCountLabel(0, false), hasMore: false };
  }
  const pageHasMore = raw.length > limit;
  const slice = raw.slice(0, limit);
  const rows: BlockscoutTokenTransferRow[] = [];
  for (const t of slice) {
    if (!t.hash) continue;
    if (isLikelyNftTokenTx(t)) continue;
    const from = (t.from ?? "").toLowerCase();
    const to = (t.to ?? "").toLowerCase();
    const direction: "in" | "out" = from === addr ? "out" : "in";
    const dec = Number(t.tokenDecimal);
    const decimals = Number.isFinite(dec) ? dec : 18;
    const amountLabel = fmtTokenAmount(t.value ?? "0", decimals);
    const dustSuspect = isDustLikeInbound(direction, t.value ?? "0", decimals);
    rows.push({
      hash: t.hash,
      short: shortTxHash(t.hash),
      symbol: tokenFaceSymbol(t.tokenSymbol, t.contractAddress),
      amountLabel,
      direction,
      tokenAddress: (t.contractAddress ?? "").toLowerCase(),
      counterparty: direction === "in" ? from : to,
      dustSuspect,
    });
  }
  return {
    rows,
    countLabel: xferCountLabel(rows.length, pageHasMore),
    hasMore: pageHasMore,
  };
}

/** Etherscan-style tokentx (Blockscout v1). v2 /token-transfers can hang — not used here. */
export async function fetchBlockscoutTokenTransfers(
  address: string,
  limit = TOKEN_TX_FACE_LIMIT,
  page = 1,
): Promise<{
  rows: BlockscoutTokenTransferRow[];
  countLabel: string;
  hasMore: boolean;
  error?: string;
}> {
  const addr = address.trim().toLowerCase();
  if (!/^0x[a-f0-9]{40}$/.test(addr)) {
    return { rows: [], countLabel: xferCountLabel(0, false), hasMore: false };
  }
  return coalesce(
    `blockscout:tokentx:${addr}:p${page}:l${limit}`,
    POLITE.blockscoutTtlMs,
    () => fetchBlockscoutTokenTransfersUncached(address, limit, page),
  );
}

/** Live desk read: native balance + recent txs from Blockscout. Fails soft per field. */
export async function fetchBlockscoutDeskSnapshot(
  address: string,
): Promise<BlockscoutDeskSnapshot> {
  const addr = address.trim();
  if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) {
    return { ok: false, error: "invalid address" };
  }

  const cacheKey = `blockscout:${addr.toLowerCase()}`;
  const hit = cacheGet<BlockscoutDeskSnapshot>(cacheKey, POLITE.blockscoutTtlMs);
  if (hit !== undefined) return hit;

  const snapshot = await fetchBlockscoutDeskSnapshotInner(addr);
  if (snapshot.ok) cacheSet(cacheKey, snapshot);
  return snapshot;
}

async function fetchBlockscoutDeskSnapshotInner(
  addr: string,
): Promise<BlockscoutDeskSnapshot> {
  return coalesce(`blockscout:inflight:${addr.toLowerCase()}`, 5_000, async () => {
    const balanceUrl = `${PULSE_BLOCKSCOUT_API}?module=account&action=balance&address=${encodeURIComponent(addr)}`;

    const [balanceR, txPrimaryR, tokenXfers] = await Promise.all([
      getJson(balanceUrl),
      getJson(v2TxUrl(addr)),
      fetchBlockscoutTokenTransfers(addr),
    ]);

    let balanceError: string | undefined;
    let balanceJ: EtherscanBalance | null = null;
    if (balanceR.ok) {
      balanceJ = balanceR.data as EtherscanBalance;
    } else {
      balanceError = `balance: ${balanceR.error}`;
    }

    let txError: string | undefined;
    let txJ: V2TxPage | null = null;
    if (txPrimaryR.ok) {
      txJ = txPrimaryR.data as V2TxPage;
    } else {
      const fallback = await getJson(v2TxFallbackUrl(addr));
      if (fallback.ok) {
        txJ = fallback.data as V2TxPage;
      } else {
        txError = `tx v2: ${txPrimaryR.error}; fallback: ${fallback.error}`;
      }
    }

    let balanceWei = 0n;
    let balanceLabel = "balance unavailable";
    if (balanceJ?.status === "1" && balanceJ.result != null) {
      try {
        balanceWei = BigInt(balanceJ.result);
        balanceLabel = `${formatPls(balanceWei)} PLS`;
      } catch {
        balanceError = "balance parse error";
        balanceLabel = balanceError;
      }
    } else if (balanceJ) {
      balanceError =
        balanceJ.message?.trim() || `balance status ${balanceJ.status ?? "?"}`;
      balanceLabel = balanceError;
    }

    const items = txJ?.items?.filter((t) => t.hash) ?? [];
    const hasMore = txJ?.next_page_params != null;
    const txs = items.slice(0, 5).map((t) => ({
      hash: t.hash!,
      short: shortTxHash(t.hash!),
      outcome: txOutcome(t),
      timestamp: typeof t.timestamp === "string" && Number.isFinite(Date.parse(t.timestamp))
        ? new Date(t.timestamp).toISOString()
        : undefined,
    }));

    return {
      ok: true as const,
      balanceWei,
      balanceLabel,
      balanceError,
      txCountLabel: txError
        ? "tx list unavailable"
        : txCountLabel(items, hasMore),
      txError,
      txs,
      tokenTransfers: tokenXfers.rows,
      tokenTransferCountLabel: tokenXfers.error
        ? "token xfers unavailable"
        : tokenXfers.countLabel,
      tokenTransferHasMore: tokenXfers.hasMore,
      tokenTransferError: tokenXfers.error,
    };
  });
}

export function explorerAddressUrl(origin: string, address: string): string {
  const base = origin.replace(/\/$/, "");
  return `${base}/address/${address}`;
}

export function explorerTxUrl(origin: string, hash: string): string {
  const base = origin.replace(/\/$/, "");
  return `${base}/tx/${hash}`;
}

/** Blockscout token page (ERC-20 contract). */
export function explorerBlockUrl(origin: string, blockHash: string): string {
  const base = origin.replace(/\/$/, "");
  return `${base}/block/${blockHash}`;
}

export function explorerTokenUrl(origin: string, tokenAddress: string): string {
  const base = origin.replace(/\/$/, "");
  return `${base}/token/${tokenAddress}`;
}
