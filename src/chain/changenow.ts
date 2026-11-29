/**
 * ChangeNOW — anonymous v3 estimate (read-only on desk).
 * Docs: https://changenow.io/llms.txt
 * GET https://vip-api.changenow.io/v3/exchange/estimate
 *
 * Fees are embedded in `rate`; v3 returns no separate fee breakdown.
 */

import { cacheGet, cacheSet, gateQuote, POLITE, politeFetch } from "../lib/polite";

export const CHANGENOW_ESTIMATE_URL =
  "https://vip-api.changenow.io/v3/exchange/estimate" as const;

/** Pulse inbound presets — network tickers from live estimate probes. */
export const CHANGENOW_PRESETS = [
  {
    id: "btc-pls",
    label: "BTC → PLS",
    fromCurrency: "btc",
    fromNetwork: "btc",
    toCurrency: "pls",
    toNetwork: "pulse",
    defaultAmount: "0.0001",
  },
  {
    id: "eth-pls",
    label: "ETH → PLS",
    fromCurrency: "eth",
    fromNetwork: "eth",
    toCurrency: "pls",
    toNetwork: "pulse",
    defaultAmount: "0.01",
  },
  {
    id: "usdt-pls",
    label: "USDT → PLS",
    fromCurrency: "usdt",
    fromNetwork: "eth",
    toCurrency: "pls",
    toNetwork: "pulse",
    defaultAmount: "10",
  },
  {
    id: "ltc-pls",
    label: "LTC → PLS",
    fromCurrency: "ltc",
    fromNetwork: "ltc",
    toCurrency: "pls",
    toNetwork: "pulse",
    defaultAmount: "0.1",
  },
] as const;

export type ChangeNowPresetId = (typeof CHANGENOW_PRESETS)[number]["id"];

export type ChangeNowQuoteOk = {
  ok: true;
  toAmount: string;
  fromAmount: string;
  rate: string;
  minAmount: string;
  maxAmount: string;
  limitsUnit: string;
  provider: string;
  speedForecastMinutes: string | null;
  highNetworkFee: boolean;
  warning: string | null;
  quoteId: string;
  fromSymbol: string;
  toSymbol: string;
};

export type ChangeNowQuoteErr = { ok: false; error: string };

export type ChangeNowLimits = {
  minAmount: string;
  maxAmount: string;
  limitsUnit: string;
  at: number;
};

const LIMITS_TTL_MS = POLITE.reachTtlMs;

function limitsCacheKey(presetId: string): string {
  return `changenow:limits:${presetId}`;
}

/** Last successful estimate limits per preset (no extra catalog API). */
export function getCachedChangeNowLimits(
  presetId: string,
): ChangeNowLimits | undefined {
  return cacheGet<ChangeNowLimits>(limitsCacheKey(presetId), LIMITS_TTL_MS);
}

function rememberChangeNowLimits(
  presetId: string,
  minAmount: string,
  maxAmount: string,
  limitsUnit: string,
): void {
  if (!minAmount && !maxAmount) return;
  cacheSet(limitsCacheKey(presetId), {
    minAmount,
    maxAmount,
    limitsUnit,
    at: Date.now(),
  });
}

export async function quoteChangeNow(opts: {
  fromCurrency: string;
  fromNetwork: string;
  toCurrency: string;
  toNetwork: string;
  fromAmount: string;
  flow?: string;
  type?: string;
  /** For in-memory min/max cache key (optional). */
  presetId?: ChangeNowPresetId;
}): Promise<ChangeNowQuoteOk | ChangeNowQuoteErr> {
  const gated = gateQuote("changenow");
  if (gated) return { ok: false, error: gated };
  const amount = opts.fromAmount.trim();
  if (!amount || !/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
    return { ok: false, error: "amount like 0.01 or 0.0001" };
  }

  const params = new URLSearchParams({
    fromCurrency: opts.fromCurrency,
    fromNetwork: opts.fromNetwork,
    toCurrency: opts.toCurrency,
    toNetwork: opts.toNetwork,
    fromAmount: amount,
    flow: opts.flow ?? "standard",
    type: opts.type ?? "direct",
  });

  const qs = params.toString();
  /* Always same-origin desk proxy — Vite + portable zip (CORS-safe). */
  const url = `/changenow-quote?${qs}`;
  let res: Response;
  try {
    res = await politeFetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
    });
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "changenow fetch failed",
    };
  }

  const text = await res.text();
  if (!res.ok) {
    return {
      ok: false,
      error: `ChangeNOW HTTP ${res.status}: ${text.slice(0, 160)}`,
    };
  }

  let j: Record<string, unknown>;
  try {
    j = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { ok: false, error: "bad JSON from ChangeNOW" };
  }

  const quote = (j.quote ?? j) as Record<string, unknown>;
  const toAmount = String(quote.toAmount ?? "");
  if (!toAmount) {
    return { ok: false, error: "no toAmount in quote" };
  }

  const fromCurrency = String(quote.fromCurrency ?? opts.fromCurrency);
  const toCurrency = String(quote.toCurrency ?? opts.toCurrency);

  const minAmount = String(quote.minAmount ?? "");
  const maxAmount = String(quote.maxAmount ?? "");
  const limitsUnit = String(quote.limitsUnit ?? fromCurrency);
  if (opts.presetId) {
    rememberChangeNowLimits(opts.presetId, minAmount, maxAmount, limitsUnit);
  }

  return {
    ok: true,
    toAmount,
    fromAmount: String(quote.fromAmount ?? amount),
    rate: String(quote.rate ?? ""),
    minAmount,
    maxAmount,
    limitsUnit,
    provider: String(quote.provider ?? "changenow"),
    speedForecastMinutes:
      quote.speedForecastMinutes != null
        ? String(quote.speedForecastMinutes)
        : null,
    highNetworkFee: quote.highNetworkFee === true,
    warning: quote.warning != null ? String(quote.warning) : null,
    quoteId: String(quote.quoteId ?? ""),
    fromSymbol: fromCurrency.toUpperCase(),
    toSymbol: toCurrency.toUpperCase(),
  };
}