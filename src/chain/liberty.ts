/**
 * Liberty Swap V3 — public quote API (read-only on desk).
 * Docs: https://docs.libertyswap.finance/resources/liberty-swap-api
 * Base: https://apis.libertyswap.finance/v3/swap
 *
 * Quote only here — no broadcast. Door→live = real destAmount + fee %.
 */

import { gateQuote, politeFetch } from "../lib/polite";
import {
  parseLibertySettleFromQuote,
  type LibertyQuoteSettle,
} from "./libertySettle";

export const LIBERTY_API_BASE = "https://apis.libertyswap.finance/v3/swap" as const;
export const LIBERTY_QUOTE_ENDPOINT = `${LIBERTY_API_BASE}/quote` as const;
export const LIBERTY_ROUTERS_URL =
  "https://apis.libertyswap.finance/v3/app/routers" as const;

/** Common inbound sources → PulseChain USDC. */
export const LIBERTY_SRC_CHAINS = [
  { id: 42161, label: "Arbitrum" },
  { id: 8453, label: "Base" },
  { id: 1, label: "Ethereum" },
  { id: 56, label: "BSC" },
  { id: 4663, label: "Robinhood" },
  /** Docs 2.0 id · V3 quote is EVM-first; Solana may need SVM builder */
  { id: 101, label: "Solana" },
  { id: 137, label: "Polygon" },
  { id: 10, label: "Optimism" },
  { id: 43114, label: "Avalanche" },
] as const;

/** Leg chips on LibertyNode face → inbound From-chain. */
export const LIBERTY_LEG_CHIPS = [
  { id: 56, label: "BSC" },
  { id: 4663, label: "Robinhood" },
  { id: 101, label: "Solana" },
] as const;

export const LIBERTY_DST_CHAIN = 369;
export const LIBERTY_SRC_CHAIN_PULSE = 369;

/**
 * Outbound — Pulse USDC → origin USDC (quote API: srcChain 369).
 * WETH dstToken omitted — Liberty returns HTTP 400 Invalid quote request
 * (lab/entries/LIBERTY-BREAK.md). Keep USDC only.
 */
export const LIBERTY_OUTBOUND_DSTS = [
  { id: 1, label: "Ethereum" },
  { id: 8453, label: "Base" },
  { id: 42161, label: "Arbitrum" },
] as const;

export type LibertyQuoteDirection = "inbound" | "outbound";

/** Placeholder recipient when Lab address unset — quote still returns fees. */
export const LIBERTY_QUOTE_FALLBACK_RECIPIENT =
  "0xeaEAcA6cB7806e815CF7D75A637EC96159519230";

export type LibertyQuoteOk = {
  ok: true;
  srcAmount: string;
  destAmount: string;
  destHuman: string;
  protocolPct: number;
  protocolFee: string;
  routeType: string;
  to: string;
  srcSymbol: string;
  destSymbol: string;
  destDecimals: number;
  srcChain: number;
  dstChain: number;
  /** Approve + router calldata for source-chain settle (router often unverified on scan). */
  settle?: LibertyQuoteSettle;
};

export type LibertyQuoteErr = { ok: false; error: string };

function formatDest(amount: string, decimals: number): string {
  try {
    const n = BigInt(amount);
    const base = 10n ** BigInt(decimals);
    const whole = n / base;
    const frac = n % base;
    const fracStr = frac.toString().padStart(decimals, "0").replace(/0+$/, "");
    return fracStr ? `${whole}.${fracStr}` : whole.toString();
  } catch {
    return amount;
  }
}

export async function quoteLiberty(opts: {
  srcToken?: string;
  dstToken?: string;
  /** smallest units, e.g. 1000000000 = 1000 USDC */
  amount: string;
  srcChain: number;
  dstChain?: number;
  recipient: string;
}): Promise<LibertyQuoteOk | LibertyQuoteErr> {
  const gated = gateQuote("liberty");
  if (gated) return { ok: false, error: gated };
  const amount = opts.amount.trim();
  if (!/^\d+$/.test(amount) || BigInt(amount) <= 0n) {
    return { ok: false, error: "amount must be > 0 (smallest units)" };
  }
  const recipient = opts.recipient.trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(recipient)) {
    return { ok: false, error: "need a 0x recipient (Lab bar)" };
  }

  const srcChain = opts.srcChain;
  const dstChain = opts.dstChain ?? LIBERTY_DST_CHAIN;
  const params = new URLSearchParams({
    srcToken: opts.srcToken ?? "USDC",
    dstToken: opts.dstToken ?? "USDC",
    amount,
    srcChain: String(srcChain),
    dstChain: String(dstChain),
    recipient,
  });

  const qs = params.toString();
  /* Always same-origin desk proxy — Vite + portable zip (CORS-safe). */
  const url = `/liberty-quote?${qs}`;
  let res: Response;
  try {
    res = await politeFetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
    });
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "liberty fetch failed",
    };
  }

  const text = await res.text();
  if (!res.ok) {
    return {
      ok: false,
      error: `Liberty HTTP ${res.status}: ${text.slice(0, 160)}`,
    };
  }

  let j: Record<string, unknown>;
  try {
    j = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { ok: false, error: "bad JSON from Liberty" };
  }

  const destAmount = String(j.destAmount ?? "");
  const srcAmount = String(j.srcAmount ?? amount);
  const fee = (j.fee ?? {}) as Record<string, unknown>;
  const protocol = (fee.protocol ?? {}) as Record<string, unknown>;
  const route = (j.route ?? {}) as Record<string, unknown>;
  const srcToken = (j.srcToken ?? {}) as Record<string, unknown>;
  const destToken = (j.destToken ?? {}) as Record<string, unknown>;
  const destDecimals =
    typeof destToken.decimals === "number" ? destToken.decimals : 6;
  const protocolPct =
    typeof protocol.percentage === "number" ? protocol.percentage : 0;

  if (!destAmount) {
    return { ok: false, error: "no destAmount in quote" };
  }

  const settle = parseLibertySettleFromQuote(j, srcChain, dstChain);
  const settleOk = "error" in settle ? undefined : settle;

  return {
    ok: true,
    srcAmount,
    destAmount,
    destHuman: formatDest(destAmount, destDecimals),
    protocolPct,
    protocolFee: String(protocol.amount ?? ""),
    routeType: String(route.type ?? "?"),
    to: String(j.to ?? ""),
    srcSymbol: String(srcToken.symbol ?? "USDC"),
    destSymbol: String(destToken.symbol ?? "USDC"),
    destDecimals,
    srcChain,
    dstChain,
    settle: settleOk,
  };
}

let libertyRouterAddrs: Set<string> | null = null;

/** Optional thin sanity check — quote `to` vs Liberty routers registry. */
export async function warnLibertyQuoteTo(to: string): Promise<string | null> {
  const needle = to.trim().toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(needle)) return null;
  try {
    if (!libertyRouterAddrs) {
      const res = await politeFetch(LIBERTY_ROUTERS_URL, {
        method: "GET",
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const j = (await res.json()) as unknown;
      const addrs = new Set<string>();
      const rows = (() => {
        if (Array.isArray(j)) return j;
        if (j && typeof j === "object") {
          const data = (j as { data?: unknown }).data;
          if (Array.isArray(data)) return data;
          const routers = (j as { routers?: unknown }).routers;
          if (Array.isArray(routers)) return routers;
        }
        return [];
      })();
      for (const row of rows) {
        if (row && typeof row === "object") {
          const o = row as { router?: string; address?: string };
          const addr = o.router ?? o.address;
          if (typeof addr === "string" && /^0x/i.test(addr)) {
            addrs.add(addr.toLowerCase());
          }
        }
      }
      if (addrs.size === 0) return null;
      libertyRouterAddrs = addrs;
    }
    if (!libertyRouterAddrs.has(needle)) {
      return `quote.to ${to.slice(0, 10)}… not in Liberty routers list (check route)`;
    }
  } catch {
    return null;
  }
  return null;
}

/** Probe API without a full quote — routers registry. */
export async function probeLibertyApi(): Promise<{
  ok: boolean;
  ms: number;
  status: number | null;
  note?: string;
}> {
  const t0 = Date.now();
  try {
    const res = await politeFetch(LIBERTY_ROUTERS_URL, {
      method: "GET",
      signal: AbortSignal.timeout(8000),
    });
    return {
      ok: res.ok,
      ms: Date.now() - t0,
      status: res.status,
      note: res.ok ? "routers registry" : await res.text().then((x) => x.slice(0, 80)),
    };
  } catch (e) {
    return {
      ok: false,
      ms: Date.now() - t0,
      status: null,
      note: e instanceof Error ? e.message : "fail",
    };
  }
}
