/**
 * Remember last Ours bag scan per address — Refresh re-hits RPC, idle uses cache.
 */

export type DeskBagHolding = {
  symbol: string;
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
    const raw = localStorage.getItem(KEY);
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
    localStorage.setItem(KEY, JSON.stringify(snap));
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

export function formatUsd(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  if (n >= 1000) return `$${n.toFixed(0)}`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  if (n >= 0.01) return `$${n.toFixed(3)}`;
  return `$${n.toExponential(2)}`;
}

export function formatAmt(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(2)}k`;
  if (n >= 1) return n.toFixed(2);
  return n.toPrecision(3);
}
