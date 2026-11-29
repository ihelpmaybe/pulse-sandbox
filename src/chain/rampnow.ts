/**
 * RampNow — partner Intent API only (no anonymous quote on desk).
 * Docs: https://docs.rampnow.io/api-reference/onramp-&-offramp-intent/get-a-quote
 * POST {prod}/api/partner/v1/ext/ramp_order/quote
 * Auth: X-RAMPNOW-API-KEY + X-RAMPNOW-TIMESTAMP + X-RAMPNOW-SIGN (HMAC-SHA256)
 */

export const RAMPNOW_QUOTE_URL =
  "https://api.rampnow.io/api/partner/v1/ext/ramp_order/quote" as const;

export const RAMPNOW_SANDBOX_QUOTE_URL =
  "https://api.sandbox.rampnow.io/api/partner/v1/ext/ramp_order/quote" as const;

export const RAMPNOW_AUTH_DOCS = "https://docs.rampnow.io/api-reference/authentication" as const;

export const RAMPNOW_QUOTE_KILL_IF =
  "Operator provisions partner sandbox API key for desk, or RampNow ships anonymous estimate endpoint." as const;

/** Unauthenticated probe — expect 401 / not_authorized_err (confirms key gate). */
export async function probeRampNowQuoteAuth(
  sandbox = false,
): Promise<{ ok: boolean; status: number; body: string }> {
  const url = sandbox ? RAMPNOW_SANDBOX_QUOTE_URL : RAMPNOW_QUOTE_URL;
  const body = JSON.stringify({
    orderType: "buy",
    srcCurrency: "EUR",
    srcChain: "fiat",
    srcAmount: "250",
    dstCurrency: "ETH",
    dstChain: "ethereum",
  });
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body,
      signal: AbortSignal.timeout(12_000),
    });
  } catch (e) {
    return {
      ok: false,
      status: 0,
      body: e instanceof Error ? e.message : "fetch failed",
    };
  }
  const text = await res.text();
  return { ok: res.ok, status: res.status, body: text.slice(0, 240) };
}