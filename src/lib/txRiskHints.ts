/**
 * Thin pre-confirm risk hints — catalog + Dex liquidity + address defense.
 * Not an audit.
 */
import { PULSE_COINS } from "../modules/coins";
import { addressDefenseHints, findLookalike } from "./addressDefense";
import { fetchDexQuote } from "./dexscreener";

export type TxRiskHint = {
  tone: "ok" | "warn" | "info";
  text: string;
};

const KNOWN = new Map(
  PULSE_COINS.filter((c) => c.id !== "pls").map((c) => [
    c.address.toLowerCase(),
    c.symbol,
  ]),
);

function isAddr(s: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/i.test(s.trim());
}

/** Sync hints (no network) — destination / catalog / poison lookalike. */
export function syncTxRiskHints(args: {
  tokenAddress?: string | null;
  recipient?: string | null;
  amountHuman?: string | null;
  fromAddress?: string | null;
  trustedAddresses?: readonly string[] | null;
}): TxRiskHint[] {
  const out: TxRiskHint[] = [];
  const amt = args.amountHuman?.trim() ?? "";
  if (amt === "0" || amt === "0.0") {
    out.push({ tone: "warn", text: "Amount is zero" });
  }
  const tok = args.tokenAddress?.trim().toLowerCase() ?? "";
  if (tok && isAddr(tok) && !KNOWN.has(tok)) {
    const match = findLookalike(tok, Array.from(KNOWN.keys()));
    out.push({
      tone: "warn",
      text: match
        ? `Token contract resembles ${KNOWN.get(match.trusted)}. Check digit ${match.firstDifferentDigit} after 0x against the catalog address.`
        : "Token not in desk core catalog — verify address",
    });
  } else if (tok && KNOWN.has(tok)) {
    out.push({
      tone: "ok",
      text: `Known desk token · ${KNOWN.get(tok)}`,
    });
  }
  out.push(
    ...addressDefenseHints({
      recipient: args.recipient,
      fromAddress: args.fromAddress,
      trustedAddresses: args.trustedAddresses,
    }),
  );
  return out;
}

/** Async liquidity peek for ERC-20 out / send token. */
export async function asyncTxRiskHints(args: {
  tokenAddress?: string | null;
}): Promise<TxRiskHint[]> {
  const tok = args.tokenAddress?.trim() ?? "";
  if (!tok || !isAddr(tok)) return [];
  if (KNOWN.has(tok.toLowerCase())) {
    /* still peek liq for thin pools */
  }
  try {
    const q = await fetchDexQuote(tok);
    if (!q.priced) {
      return [
        {
          tone: "warn",
          text: q.reason ?? "No public price found — thin or unknown token",
        },
      ];
    }
    if (q.liquidityUsd > 0 && q.liquidityUsd < 25_000) {
      return [
        {
          tone: "warn",
          text: `Thin liquidity ~$${Math.round(q.liquidityUsd).toLocaleString()}`,
        },
      ];
    }
    if (q.liquidityUsd >= 25_000) {
      return [
        {
          tone: "info",
          text: `Pool depth ~$${Math.round(q.liquidityUsd).toLocaleString()}`,
        },
      ];
    }
  } catch {
    return [{ tone: "info", text: "Liquidity check skipped" }];
  }
  return [];
}
