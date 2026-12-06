/**
 * Remember last Ours bag scan per address — Refresh re-hits RPC, idle uses cache.
 */

import type { TokenUsdQuote } from "../lib/tokenPrices";

export type HoldingRow = {
  symbol: string;
  tokenAddress?: string | null;
  quote?: TokenUsdQuote;
};

export type DeskBagHolding = HoldingRow & {
  kind: string;
  amount: number;
  usd: number | null;
  priced: boolean;
};

export type DeskBagSnapshot = {
  v: 1;
  address: string;
  at: string;
  pricedUsd: number;
  unpricedCount: number;
  holdings: DeskBagHolding[];
  /** ours = pulse-portfolio :3131 · degraded = desk RPC balances */
  source?: "ours" | "degraded";
};

const KEY = "pulse-desk-bag-v1";

function normAddr(a: string): string {
  return a.trim().toLowerCase();
}

export function readBagSnapshot(address: string): DeskBagSnapshot | null {
  try {
    // Older desks stored only the last wallet under the unqualified key.
    const raw = localStorage.getItem(`${KEY}:${normAddr(address)}`) ?? localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DeskBagSnapshot;
    if (parsed?.v !== 1 || !parsed.address) return null;
    if (normAddr(parsed.address) !== normAddr(address)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeBagSnapshot(snap: DeskBagSnapshot): void {
  try {
    localStorage.setItem(`${KEY}:${normAddr(snap.address)}`, JSON.stringify(snap));
  } catch {
    /* quota */
  }
}

export function formatBagAge(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "cached";
  const sec = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.round(sec / 60)}m ago`;
  return `${Math.round(sec / 3600)}h ago`;
}

/** hours-082 — missing price stays blank, never $0 theater */
export function formatUsd(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "";
  if (n >= 1000) return `$${n.toFixed(0)}`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  if (n >= 0.01) return `$${n.toFixed(3)}`;
  return `$${n.toExponential(2)}`;
}

/** hours-083 — bag total is the sum of priced rows (cent rounding OK) */
export function sumPricedHoldings(holdings: DeskBagHolding[]): number {
  let sum = 0;
  for (const h of holdings) {
    if (!h.priced || h.usd == null || !Number.isFinite(h.usd)) continue;
    sum += h.usd;
  }
  return sum;
}

export function faceSymbol(
  symbol: string | undefined | null,
  tokenAddress?: string | null,
): string {
  const s = (symbol ?? "").trim();
  if (s && s !== "?" && s.toUpperCase() !== "TOKEN") return s;
  const a = (tokenAddress ?? "").trim();
  if (/^0x[a-fA-F0-9]{40}$/.test(a)) {
    return `${a.slice(0, 6)}…${a.slice(-4)}`;
  }
  return s || "unknown";
}

export function formatAmt(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(2)}k`;
  if (n >= 1) return n.toFixed(2);
  return n.toPrecision(3);
}
