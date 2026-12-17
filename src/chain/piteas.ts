/**
 * Piteas aggregator — public sdk.piteas.io (GET /quote).
 * Quote + calldata from methodParameters; device signs via Connect.
 * Docs: https://docs.piteas.io/piteas-sdk-api
 */
import { encodeFunctionData, erc20Abi, type Address, type Hex } from "viem";
import { gateQuote, politeFetch } from "../lib/polite";
import { PULSE_COINS, type CoinDef } from "../modules/coins";
import { formatUnits, parseAmount, isNative, readAllowance } from "./pulsex";

export { isNative, readAllowance };

export const PITEAS_API_BASE = "https://sdk.piteas.io" as const;
export const PITEAS_QUOTE_ENDPOINT = `${PITEAS_API_BASE}/quote` as const;

export function tradeableCoins(): CoinDef[] {
  /* Match PulseX desk — PRVX is a live eUSDC corridor leg. */
  return PULSE_COINS;
}

/** Piteas native convention: "PLS" (not zero address). */
export function piteasTokenParam(coin: CoinDef): string {
  return isNative(coin) ? "PLS" : coin.address;
}

function hexOrDecWei(v: unknown): bigint | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  try {
    if (/^0x[0-9a-fA-F]+$/i.test(s)) return BigInt(s);
    if (/^\d+$/.test(s)) return BigInt(s);
  } catch {
    return null;
  }
  return null;
}

function routeProtocols(route: unknown): string[] {
  const out = new Set<string>();
  const walk = (node: unknown) => {
    if (Array.isArray(node)) {
      for (const c of node) walk(c);
      return;
    }
    const rec =
      node !== null && typeof node === "object"
        ? (node as Record<string, unknown>)
        : null;
    if (!rec) return;
    for (const [k, val] of Object.entries(rec)) {
      if (
        (k.toLowerCase().includes("exchange") ||
          k.toLowerCase() === "protocol" ||
          k.toLowerCase() === "dex") &&
        typeof val === "string" &&
        val
      ) {
        out.add(val);
      }
      walk(val);
    }
  };
  walk(route);
  return [...out];
}

export type PiteasQuoteSummary = {
  endpoint: string;
  amountIn: string;
  amountOut: string;
  amountOutMin?: string;
  gasUseEstimate?: number | null;
  protocols: string[];
  srcSymbol?: string;
  destSymbol?: string;
  raw: unknown;
};

export type PiteasQuoteOk = {
  ok: true;
  amountOut: bigint;
  destDecimals: number;
  summary: PiteasQuoteSummary;
  /** From methodParameters.to — Piteas router / execution target */
  swapTo?: Address;
  swapCalldata?: Hex;
  swapValue?: bigint;
  router?: Address;
};

export type PiteasQuoteErr = { ok: false; error: string };

/** hours-047 — timeout / no route / bad pair stay distinct; never invent a price */
export function plainPiteasQuoteError(raw: string): string {
  const msg = raw.trim();
  if (!msg) return "Piteas quote failed";
  const lower = msg.toLowerCase();
  if (lower.includes("timeout") || lower.includes("timed out") || lower.includes("aborted"))
    return "timeout — aggregator did not answer";
  if (
    lower.includes("failed to fetch") ||
    lower.includes("network") ||
    lower.includes("econnrefused")
  )
    return "aggregator unreachable";
  if (
    lower.includes("no route") ||
    lower.includes("noroute") ||
    lower.includes("methodparameters")
  )
    return "no route — aggregator has no path for this pair";
  if (lower.includes("same token") || lower.includes("invalid token") || lower.includes("bad pair"))
    return "bad pair — pick two different listed coins";
  if (msg.length > 96) return `${msg.slice(0, 92)}…`;
  return msg;
}

export async function quotePiteas(
  tokenIn: CoinDef,
  tokenOut: CoinDef,
  amountIn: bigint,
  opts?: { allowedSlippage?: number; account?: string },
): Promise<PiteasQuoteOk | PiteasQuoteErr> {
  const gated = gateQuote("piteas");
  if (gated) return { ok: false, error: gated };
  if (amountIn <= 0n) return { ok: false, error: "amount must be > 0" };

  const tokenInParam = piteasTokenParam(tokenIn);
  const tokenOutParam = piteasTokenParam(tokenOut);
  if (tokenInParam.toLowerCase() === tokenOutParam.toLowerCase()) {
    return { ok: false, error: "same token in/out" };
  }

  const rawSlip = opts?.allowedSlippage ?? 0.5;
  const slip =
    typeof rawSlip === "number" && Number.isFinite(rawSlip)
      ? Math.min(100, Math.max(0, rawSlip))
      : 0.5;
  const params = new URLSearchParams({
    tokenInAddress: tokenInParam,
    tokenOutAddress: tokenOutParam,
    amount: amountIn.toString(10),
    allowedSlippage: String(slip),
  });
  if (opts?.account) params.set("account", opts.account);

  const url = `${PITEAS_QUOTE_ENDPOINT}?${params.toString()}`;

  let res: Response;
  try {
    res = await politeFetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(25_000),
    });
  } catch (e) {
    return {
      ok: false,
      error: plainPiteasQuoteError(
        e instanceof Error ? e.message : "Piteas network error",
      ),
    };
  }

  if (res.status === 429) {
    return {
      ok: false,
      error: "Piteas rate limit (429) — beta ~10/min, retry shortly",
    };
  }

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { ok: false, error: `Piteas invalid JSON (HTTP ${res.status})` };
  }

  if (!res.ok) {
    const rec =
      body !== null && typeof body === "object"
        ? (body as Record<string, unknown>)
        : null;
    const msg =
      (rec && typeof rec.message === "string" && rec.message) ||
      (rec && typeof rec.error === "string" && rec.error) ||
      `Piteas HTTP ${res.status}`;
    return { ok: false, error: plainPiteasQuoteError(msg) };
  }

  const root =
    body !== null && typeof body === "object"
      ? (body as Record<string, unknown>)
      : null;
  if (!root) return { ok: false, error: "Piteas returned non-object JSON" };

  const mp =
    root.methodParameters !== null &&
    typeof root.methodParameters === "object"
      ? (root.methodParameters as Record<string, unknown>)
      : null;
  if (!mp || typeof mp.calldata !== "string") {
    return {
      ok: false,
      error: "no route — aggregator has no path for this pair",
    };
  }

  const destAmount = hexOrDecWei(root.destAmount);
  if (destAmount === null || destAmount <= 0n) {
    return { ok: false, error: "zero or unreadable amountOut" };
  }

  const destTok =
    root.destToken !== null && typeof root.destToken === "object"
      ? (root.destToken as Record<string, unknown>)
      : null;
  const destDecimals =
    typeof destTok?.decimals === "number"
      ? destTok.decimals
      : tokenOut.decimals;

  const srcTok =
    root.srcToken !== null && typeof root.srcToken === "object"
      ? (root.srcToken as Record<string, unknown>)
      : null;

  const amountInStr =
    hexOrDecWei(root.srcAmount)?.toString(10) ?? amountIn.toString(10);
  const amountOutStr = destAmount.toString(10);

  let amountOutMin: string | undefined;
  try {
    const keepBps = Math.min(10_000, Math.max(0, Math.round((100 - slip) * 100)));
    amountOutMin = ((destAmount * BigInt(keepBps)) / 10_000n).toString(10);
  } catch {
    /* skip */
  }

  const gas =
    typeof root.gasUseEstimate === "number" ? root.gasUseEstimate : null;
  const protocols = routeProtocols(root.route);

  const swapExtract = extractMethodParameters(body);

  return {
    ok: true,
    amountOut: destAmount,
    destDecimals,
    summary: {
      endpoint: PITEAS_QUOTE_ENDPOINT,
      amountIn: amountInStr,
      amountOut: amountOutStr,
      amountOutMin,
      gasUseEstimate: gas,
      protocols,
      srcSymbol:
        typeof srcTok?.symbol === "string" ? srcTok.symbol : tokenIn.symbol,
      destSymbol:
        typeof destTok?.symbol === "string" ? destTok.symbol : tokenOut.symbol,
      raw: body,
    },
    swapTo: swapExtract?.to,
    swapCalldata: swapExtract?.calldata,
    swapValue: swapExtract?.value ?? 0n,
    router: swapExtract?.to,
  };
}

/** Defensive parse: methodParameters.{to,calldata,value} (+ fallbacks). */
export function extractMethodParameters(
  raw: unknown,
):
  | { to: Address; calldata: Hex; value: bigint }
  | null {
  const root =
    raw !== null && typeof raw === "object"
      ? (raw as Record<string, unknown>)
      : null;
  if (!root) return null;

  const mp =
    root.methodParameters !== null && typeof root.methodParameters === "object"
      ? (root.methodParameters as Record<string, unknown>)
      : null;

  const calldataRaw =
    (typeof mp?.calldata === "string" && mp.calldata) ||
    (typeof mp?.data === "string" && mp.data) ||
    (typeof root.calldata === "string" && root.calldata) ||
    (typeof root.data === "string" && root.data) ||
    "";

  const toRaw =
    (typeof mp?.to === "string" && mp.to) ||
    (typeof root.to === "string" && root.to) ||
    (typeof root.contractAddress === "string" && root.contractAddress) ||
    "";

  if (!/^0x[0-9a-fA-F]{40}$/i.test(toRaw)) return null;
  if (!/^0x[0-9a-fA-F]+$/i.test(calldataRaw)) return null;

  const value =
    hexOrDecWei(mp?.value) ?? hexOrDecWei(root.value) ?? 0n;

  return {
    to: toRaw as Address,
    calldata: calldataRaw as Hex,
    value,
  };
}

export type PreparedPiteasSwap = {
  to: Address;
  data: Hex;
  value: bigint;
  router: Address;
  needsApprove: boolean;
  approveTo?: Address;
  approveData?: Hex;
};

export function preparePiteasSwap(args: {
  quote: PiteasQuoteOk;
  tokenIn: CoinDef;
  amountIn: bigint;
}): { ok: true; prepared: PreparedPiteasSwap } | { ok: false; error: string } {
  const { quote, tokenIn, amountIn } = args;

  let to = quote.swapTo;
  let data = quote.swapCalldata;
  let value = quote.swapValue ?? 0n;
  let router = quote.router;

  if (!to || !data) {
    const extracted = extractMethodParameters(quote.summary.raw);
    if (!extracted) {
      return { ok: false, error: "missing swap calldata on quote" };
    }
    to = extracted.to;
    data = extracted.calldata;
    value = extracted.value;
    router = extracted.to;
  }

  if (!router) router = to;

  const base: PreparedPiteasSwap = {
    to,
    data,
    value,
    router,
    needsApprove: false,
  };

  if (isNative(tokenIn)) return { ok: true, prepared: base };

  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [router, amountIn],
  });

  return {
    ok: true,
    prepared: {
      ...base,
      needsApprove: true,
      approveTo: tokenIn.address as Address,
      approveData,
    },
  };
}

export { parseAmount, formatUnits };