/**
 * Hyperlane USDC warp (Ethereum → PulseChain) — read-only IGP quote.
 * Registry: hyperlane-xyz/hyperlane-registry deployments/warp_routes/USDC
 * On-chain: quoteTransferRemote on origin warp (Ethereum collateral USDC).
 */

import {
  decodeFunctionResult,
  encodeFunctionData,
  formatEther,
  formatUnits,
  pad,
  type Address,
} from "viem";
import { coalesce, gateQuote, POLITE, politeFetch } from "../lib/polite";

/** Ethereum collateral USDC warp → PulseChain synthetic. */
export const HYPERLANE_ETH_USDC_WARP =
  "0x7E5db36f762A3eae5d6ef18f16dEe9DF619bb539" as const;

export const HYPERLANE_PULSE_USDC_SYNTHETIC =
  "0xa5B0D537CeBE97f087Dc5FE5732d70719caaEc1D" as const;

export const HYPERLANE_PULSE_DOMAIN = 369;

const QUOTE_ABI = [
  {
    name: "quoteTransferRemote",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "_destination", type: "uint32" },
      { name: "_recipient", type: "bytes32" },
      { name: "_amount", type: "uint256" },
    ],
    outputs: [
      {
        type: "tuple[]",
        components: [
          { name: "token", type: "address" },
          { name: "amount", type: "uint256" },
        ],
      },
    ],
  },
] as const;

export const HYPERLANE_QUOTE_FALLBACK_RECIPIENT =
  "0xeaEAcA6cB7806e815CF7D75A637EC96159519230" as const;

export type HyperlaneIgpQuoteOk = {
  ok: true;
  amountUsdc: string;
  nativeFeeWei: string;
  nativeFeeEth: string;
  totalUsdcWei: string;
  totalUsdcHuman: string;
  recipient: Address;
};

export type HyperlaneIgpQuoteErr = { ok: false; error: string };

export function encodeHyperlaneQuoteCall(opts: {
  destination: number;
  recipient: Address;
  /** USDC human units, e.g. "100" */
  amountUsdc: string;
}): { ok: true; data: `0x${string}` } | { ok: false; error: string } {
  const amount = opts.amountUsdc.trim();
  if (!amount || !/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
    return { ok: false, error: "amount like 100 or 10.5" };
  }
  let amountWei: bigint;
  try {
    const [whole, frac = ""] = amount.split(".");
    const padded = (frac + "000000").slice(0, 6);
    amountWei = BigInt(whole) * 1_000_000n + BigInt(padded || "0");
  } catch {
    return { ok: false, error: "bad amount" };
  }
  if (amountWei <= 0n) {
    return { ok: false, error: "amount too small for 6-decimal USDC" };
  }
  const data = encodeFunctionData({
    abi: QUOTE_ABI,
    functionName: "quoteTransferRemote",
    args: [
      opts.destination,
      pad(opts.recipient, { size: 32 }),
      amountWei,
    ],
  });
  return { ok: true, data };
}

export function decodeHyperlaneQuoteResult(
  hex: `0x${string}`,
  amountUsdc: string,
  recipient: Address,
): HyperlaneIgpQuoteOk | HyperlaneIgpQuoteErr {
  try {
    const quotes = decodeFunctionResult({
      abi: QUOTE_ABI,
      functionName: "quoteTransferRemote",
      data: hex,
    }) as { token: Address; amount: bigint }[];
    const native = quotes[0];
    const token = quotes[1];
    if (!native?.amount) {
      return { ok: false, error: "no native IGP quote" };
    }
    return {
      ok: true,
      amountUsdc,
      nativeFeeWei: native.amount.toString(),
      nativeFeeEth: formatEther(native.amount),
      totalUsdcWei: token?.amount?.toString() ?? "",
      totalUsdcHuman: token?.amount
        ? formatUnits(token.amount, 6)
        : amountUsdc,
      recipient,
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "decode failed",
    };
  }
}

/** Share the most recent quote across clients of a desk proxy. Keep one entry
 * so arbitrary recipient/amount pairs cannot grow the server cache. */
export function createHyperlaneReadCache() {
  type Quote = HyperlaneIgpQuoteOk | HyperlaneIgpQuoteErr;
  let last: { key: string; until: number; quote: Promise<Quote> } | undefined;
  return (key: string, read: () => Promise<Quote>): Promise<Quote> => {
    if (last?.key === key && Date.now() < last.until) return last.quote;
    const quote = Promise.resolve().then(read);
    const entry = { key, until: Infinity, quote };
    last = entry;
    void quote.then(
      (value) => { entry.until = value.ok ? Date.now() + POLITE.rpcTtlMs : 0; },
      () => { entry.until = 0; },
    );
    return quote;
  };
}

export async function quoteHyperlaneIgpViaDesk(opts: {
  amountUsdc: string;
  recipient?: Address;
}): Promise<HyperlaneIgpQuoteOk | HyperlaneIgpQuoteErr> {
  const gated = gateQuote("hyperlane");
  if (gated) return { ok: false, error: gated };
  const recipient = (opts.recipient ??
    HYPERLANE_QUOTE_FALLBACK_RECIPIENT) as Address;
  const amountUsdc = opts.amountUsdc.trim();
  const key = `hyperlane-igp:${amountUsdc}:${recipient.toLowerCase()}`;
  return coalesce(key, POLITE.quoteMinMs, async () => {
    const q = new URLSearchParams({ amountUsdc, recipient });
    let res: Response;
    try {
      res = await politeFetch(`/hyperlane-igp-quote?${q}`, { method: "GET" });
    } catch (e) {
      return {
        ok: false as const,
        error: e instanceof Error ? e.message : "quote fetch failed",
      };
    }
    const text = await res.text();
    if (!res.ok) {
      return {
        ok: false as const,
        error: `HTTP ${res.status}: ${text.slice(0, 160)}`,
      };
    }
    try {
      return JSON.parse(text) as HyperlaneIgpQuoteOk | HyperlaneIgpQuoteErr;
    } catch {
      return { ok: false as const, error: "bad JSON" };
    }
  });
}
