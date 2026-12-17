/**
 * Rubic aggregator — public quote API (read-only on desk).
 * Docs: https://docs.rubic.finance/api-reference/router/get-best-quote
 * POST https://api-v2.rubic.exchange/api/routes/quoteBest
 */

import { gateQuote, politeFetch } from "../lib/polite";

export const RUBIC_QUOTE_BEST_URL =
  "https://api-v2.rubic.exchange/api/routes/quoteBest" as const;
export const RUBIC_QUOTE_ALL_URL =
  "https://api-v2.rubic.exchange/api/routes/quoteAll" as const;

export const RUBIC_ETH_USDC = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";
export const RUBIC_PULSE_USDC = "0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07";

/**
 * Presets that matter for Pulse inbound.
 * Pulse→ETH outbound intentionally omitted — quoteBest returns "No routes found"
 * (see lab/entries/RUBIC-BREAK.md). Re-add only when Rubic lists a working pair.
 */
export const RUBIC_PRESETS = [
  {
    id: "eth-usdc-pulse",
    label: "Ethereum USDC → PulseChain eUSDC",
    srcTokenBlockchain: "ETH",
    srcTokenAddress: RUBIC_ETH_USDC,
    dstTokenBlockchain: "PULSECHAIN",
    dstTokenAddress: RUBIC_PULSE_USDC,
  },
  {
    id: "base-usdc-pulse",
    label: "Base USDC → PulseChain eUSDC",
    srcTokenBlockchain: "BASE",
    srcTokenAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    dstTokenBlockchain: "PULSECHAIN",
    dstTokenAddress: RUBIC_PULSE_USDC,
  },
] as const;

export type RubicPresetId = (typeof RUBIC_PRESETS)[number]["id"];

export type RubicQuoteOk = {
  ok: true;
  id: string;
  providerType: string;
  swapType: string;
  destAmount: string;
  destMinAmount: string;
  durationMin: number | null;
  percentFee: number | null;
  destSymbol: string;
  srcSymbol: string;
};

export type RubicQuoteErr = { ok: false; error: string };

export type RubicCompareRoute = {
  id: string;
  providerType: string;
  destAmount: string;
  destMinAmount: string;
  percentFee: number | null;
  durationMin: number | null;
  rank: number;
};

export type RubicCompareOk = {
  ok: true;
  best: RubicCompareRoute;
  alts: RubicCompareRoute[];
};

export type RubicCompareErr = { ok: false; error: string };

export async function quoteRubicBest(opts: {
  srcTokenBlockchain: string;
  srcTokenAddress: string;
  dstTokenBlockchain: string;
  dstTokenAddress: string;
  /** human token units, e.g. "100" USDC */
  srcTokenAmount: string;
  referrer?: string;
}): Promise<RubicQuoteOk | RubicQuoteErr> {
  const gated = gateQuote("rubic");
  if (gated) return { ok: false, error: gated };
  const amount = opts.srcTokenAmount.trim();
  if (!amount || !/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
    return { ok: false, error: "amount like 100 or 10.5" };
  }

  const body = {
    srcTokenBlockchain: opts.srcTokenBlockchain,
    srcTokenAddress: opts.srcTokenAddress,
    srcTokenAmount: amount,
    dstTokenBlockchain: opts.dstTokenBlockchain,
    dstTokenAddress: opts.dstTokenAddress,
    referrer: opts.referrer ?? "pulse-desk",
  };

  let res: Response;
  try {
    /* Always same-origin desk proxy — Vite + portable zip (CORS-safe). */
    res = await politeFetch("/rubic-quote", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "rubic fetch failed",
    };
  }

  const text = await res.text();
  if (!res.ok) {
    return {
      ok: false,
      error: `Rubic HTTP ${res.status}: ${text.slice(0, 160)}`,
    };
  }

  let j: Record<string, unknown>;
  try {
    j = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { ok: false, error: "bad JSON from Rubic" };
  }

  const estimate = (j.estimate ?? {}) as Record<string, unknown>;
  const fees = (j.fees ?? {}) as Record<string, unknown>;
  const percentFees = (fees.percentFees ?? {}) as Record<string, unknown>;
  const tokens = (j.tokens ?? {}) as Record<string, unknown>;
  const from = (tokens.from ?? {}) as Record<string, unknown>;
  const to = (tokens.to ?? {}) as Record<string, unknown>;

  const destAmount = String(estimate.destinationTokenAmount ?? "");
  if (!destAmount) {
    return { ok: false, error: "no destinationTokenAmount" };
  }

  const percentFee =
    typeof percentFees.percent === "number" ? percentFees.percent : null;

  return {
    ok: true,
    id: String(j.id ?? ""),
    providerType: String(j.providerType ?? "?"),
    swapType: String(j.swapType ?? "?"),
    destAmount,
    destMinAmount: String(estimate.destinationTokenMinAmount ?? ""),
    durationMin:
      typeof estimate.durationInMinutes === "number"
        ? estimate.durationInMinutes
        : null,
    percentFee,
    destSymbol:
      opts.dstTokenBlockchain.toUpperCase() === "PULSECHAIN" &&
      opts.dstTokenAddress.toLowerCase() === RUBIC_PULSE_USDC.toLowerCase()
        ? "eUSDC"
        : String(to.symbol ?? "asset"),
    srcSymbol: String(from.symbol ?? "asset"),
  };
}

function parseRubicRoute(
  j: Record<string, unknown>,
  rank: number,
): RubicCompareRoute | null {
  const estimate = (j.estimate ?? {}) as Record<string, unknown>;
  const fees = (j.fees ?? {}) as Record<string, unknown>;
  const percentFees = (fees.percentFees ?? {}) as Record<string, unknown>;
  const destAmount = String(estimate.destinationTokenAmount ?? "");
  if (!destAmount) return null;
  const percentFee =
    typeof percentFees.percent === "number" ? percentFees.percent : null;
  return {
    id: String(j.id ?? ""),
    providerType: String(j.providerType ?? "?"),
    destAmount,
    destMinAmount: String(estimate.destinationTokenMinAmount ?? ""),
    percentFee,
    durationMin:
      typeof estimate.durationInMinutes === "number"
        ? estimate.durationInMinutes
        : null,
    rank,
  };
}

function destAmountSortKey(amount: string): bigint {
  try {
    const t = amount.trim();
    if (!/^\d+(\.\d+)?$/.test(t)) return 0n;
    const [w, f = ""] = t.split(".");
    const frac = (f + "000000").slice(0, 6);
    return BigInt(w) * 1_000_000n + BigInt(frac);
  } catch {
    return 0n;
  }
}

/** Top routes from quoteAll — compare strip (no broadcast). */
export async function quoteRubicCompare(
  opts: {
    srcTokenBlockchain: string;
    srcTokenAddress: string;
    dstTokenBlockchain: string;
    dstTokenAddress: string;
    srcTokenAmount: string;
    referrer?: string;
  },
  limit = 3,
): Promise<RubicCompareOk | RubicCompareErr> {
  const gated = gateQuote("rubic");
  if (gated) return { ok: false, error: gated };
  const amount = opts.srcTokenAmount.trim();
  if (!amount || !/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
    return { ok: false, error: "amount like 100 or 10.5" };
  }

  const body = {
    srcTokenBlockchain: opts.srcTokenBlockchain,
    srcTokenAddress: opts.srcTokenAddress,
    srcTokenAmount: amount,
    dstTokenBlockchain: opts.dstTokenBlockchain,
    dstTokenAddress: opts.dstTokenAddress,
    referrer: opts.referrer ?? "pulse-desk",
  };

  let res: Response;
  try {
    res = await politeFetch(RUBIC_QUOTE_ALL_URL, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "rubic fetch failed",
    };
  }

  const text = await res.text();
  if (!res.ok) {
    return {
      ok: false,
      error: `Rubic HTTP ${res.status}: ${text.slice(0, 160)}`,
    };
  }

  let j: Record<string, unknown>;
  try {
    j = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { ok: false, error: "bad JSON from Rubic" };
  }

  const rawRoutes = Array.isArray(j.routes) ? j.routes : [];
  const parsed = rawRoutes
    .map((r, i) =>
      typeof r === "object" && r !== null
        ? parseRubicRoute(r as Record<string, unknown>, i + 1)
        : null,
    )
    .filter((r): r is RubicCompareRoute => r != null);

  parsed.sort((a, b) => {
    const ka = destAmountSortKey(a.destAmount);
    const kb = destAmountSortKey(b.destAmount);
    return kb > ka ? 1 : kb < ka ? -1 : 0;
  });

  const top = parsed.slice(0, Math.max(1, limit));
  if (!top.length) {
    return { ok: false, error: "no routes in quoteAll" };
  }

  top.forEach((r, i) => {
    r.rank = i + 1;
  });

  return { ok: true, best: top[0]!, alts: top.slice(1) };
}
