/**
 * Bag spine fallback when pulse-portfolio (:3131) is down —
 * same core coins as Wallet Watcher via desk RPC + Dex/9mm USD hints.
 */
import { formatUnits } from "viem";
import { PULSE_COINS } from "../modules/coins";
import {
  sumPricedHoldings,
  type DeskBagHolding,
  type DeskBagSnapshot,
} from "../desk/portfolioBagCache";
import { fetchCoinBalance } from "./tokenBalances";
import { enrichTokenUsdQuotes } from "./tokenPrices";
import { mapLimit, POLITE } from "./polite";

const CORE = PULSE_COINS.filter(
  (c) => c.tags?.includes("core") || c.id === "pls",
);

export async function buildDegradedBagSnapshot(
  rpcUrl: string,
  address: string,
): Promise<DeskBagSnapshot> {
  const bals = await mapLimit(
    CORE,
    POLITE.balanceConcurrency,
    async (coin) => {
      const r = await fetchCoinBalance(rpcUrl, coin, address);
      return { coin, r };
    },
  );

  const addrs = CORE.filter((c) => c.id !== "pls").map((c) =>
    c.address.toLowerCase(),
  );
  const { map: quotes } = await enrichTokenUsdQuotes(addrs, "auto");

  const holdings: DeskBagHolding[] = [];

  for (const { coin, r } of bals) {
    if (!r.ok) {
      holdings.push({
        symbol: coin.symbol,
        kind: "token",
        amount: 0,
        usd: null,
        priced: false,
        tokenAddress: coin.id === "pls" ? null : coin.address,
      });
      continue;
    }
    const amount = Number(formatUnits(r.raw, coin.decimals));
    if (!Number.isFinite(amount) || amount <= 0) continue;

    if (coin.id === "pls") {
      const q = quotes[CORE.find((c) => c.id === "wpls")!.address.toLowerCase()];
      const px = q?.priceUsd ?? null;
      const usd = px != null ? amount * px : null;
      const priced = usd != null && Number.isFinite(usd);
      holdings.push({
        symbol: "PLS",
        kind: "native",
        amount,
        usd: priced ? usd : null,
        priced,
        tokenAddress: null,
      });
      continue;
    }

    const q = quotes[coin.address.toLowerCase()];
    const px = q?.priceUsd ?? null;
    const usd = px != null ? amount * px : null;
    const priced = usd != null && Number.isFinite(usd);
    holdings.push({
      symbol: coin.symbol,
      kind: "token",
      amount,
      usd: priced ? usd : null,
      priced,
      tokenAddress: coin.address,
    });
  }

  holdings.sort((a, b) => (b.usd ?? 0) - (a.usd ?? 0));
  const pricedUsd = sumPricedHoldings(holdings);
  const unpricedCount = holdings.filter((h) => !h.priced).length;

  return {
    v: 1,
    address,
    at: new Date().toISOString(),
    pricedUsd,
    unpricedCount,
    holdings,
    source: "degraded",
  };
}
