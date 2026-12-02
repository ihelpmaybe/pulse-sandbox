import { useCallback, useEffect, useRef, useState } from "react";
import { PULSECHAIN } from "../modules/pulsechain";
import { PULSE_COINS } from "../modules/coins";
import { WALLET_WATCH_POLL_MS } from "../modules/wallet-watch";
import type { WalletWatchPriceSource } from "../modules/wallet-watch";
import {
  explorerAddressUrl,
  explorerTokenUrl,
  fetchBlockscoutDeskSnapshot,
  fetchBlockscoutTokenTransfers,
  TOKEN_TX_FACE_LIMIT,
  type BlockscoutTokenTransferRow,
  type BlockscoutTxRow,
} from "../lib/blockscout";
import { fetchCoinBalance, formatUnits } from "../lib/tokenBalances";
import { allowNow, mapLimit, POLITE } from "../lib/polite";
import { useVisibleInterval } from "../lib/useVisiblePoll";
import {
  enrichTokenUsdQuotes,
  type TokenUsdQuote,
} from "../lib/tokenPrices";
import { WPLS } from "../chain/pulsex";
import {
  fetchHexGlobalFace,
  type HexGlobalFace,
} from "../chain/hexGlobal";
import { fetchHexStakeSummary, type HexStakeSummary } from "../chain/hexStakes";
import {
  type WalletWatchBalRow,
} from "./WalletWatchBalances";
import { fmtWatchBal, xferRowKey } from "./walletWatchUtils";
import { WATCH_MANUAL_REFRESH_KEY } from "./useWatchRefreshGate";

const WATCH_COINS = PULSE_COINS.filter(
  (c) => c.tags?.includes("core") || c.id === "pls",
);

export function useWalletWatchRefresh(
  watchAddr: string | null,
  rpcUrl: string,
  priceMode: WalletWatchPriceSource,
  pricesOnRefreshOnly: boolean,
) {
  const [rows, setRows] = useState<WalletWatchBalRow[]>([]);
  const [txs, setTxs] = useState<BlockscoutTxRow[]>([]);
  const [xfers, setXfers] = useState<BlockscoutTokenTransferRow[]>([]);
  const [status, setStatus] = useState("idle");
  const [priceHint, setPriceHint] = useState<string | null>(null);
  const [hexStakes, setHexStakes] = useState<HexStakeSummary | null>(null);
  const [hexGlobal, setHexGlobal] = useState<HexGlobalFace | null>(null);
  const [hexGlobalAt, setHexGlobalAt] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const [xferHasMore, setXferHasMore] = useState(false);
  const [xferMoreDone, setXferMoreDone] = useState(false);
  const hasDataRef = useRef(false);
  const quotesRef = useRef<Record<string, TokenUsdQuote>>({});

  const loadMoreXfers = useCallback(async () => {
    if (!watchAddr || xferMoreDone || !xferHasMore) return;
    const page2 = await fetchBlockscoutTokenTransfers(
      watchAddr,
      TOKEN_TX_FACE_LIMIT,
      2,
    );
    setXfers((prev) => {
      const seen = new Set(prev.map(xferRowKey));
      const extra = page2.rows.filter((x) => !seen.has(xferRowKey(x)));
      return [...prev, ...extra];
    });
    setXferMoreDone(true);
    setXferHasMore(false);
  }, [watchAddr, xferMoreDone, xferHasMore]);

  const refresh = useCallback(async (manual = false) => {
    if (!watchAddr) {
      setRows([]);
      setTxs([]);
      setXfers([]);
      setHexStakes(null);
      setHexGlobal(null);
      setHexGlobalAt(null);
      setPriceHint(null);
      setXferHasMore(false);
      setXferMoreDone(false);
      quotesRef.current = {};
      hasDataRef.current = false;
      setStatus("set desk address (or paste override)");
      return;
    }
    if (manual) {
      if (!allowNow(WATCH_MANUAL_REFRESH_KEY, POLITE.quoteMinMs)) return;
      setXferMoreDone(false);
    }
    if (manual || !hasDataRef.current) setStatus("reading…");
    const balRows = await mapLimit(
      WATCH_COINS,
      POLITE.balanceConcurrency,
      async (coin) => {
        const r = await fetchCoinBalance(rpcUrl, coin, watchAddr);
        const raw = r.ok ? r.raw : 0n;
        return {
          id: coin.id,
          symbol: coin.symbol,
          logo: coin.logo,
          text: r.ok ? fmtWatchBal(raw, coin.decimals) : "—",
          zero: !r.ok || raw === 0n,
          rpcOk: r.ok,
          valueUsd: null as number | null,
          coin,
          raw,
        };
      },
    );

    const priceAddrs = balRows.flatMap((row) => {
      if (row.zero) return [];
      if (row.coin.id === "pls") return [WPLS.toLowerCase()];
      if (/^0x[a-f0-9]{40}$/i.test(row.coin.address)) {
        return [row.coin.address.toLowerCase()];
      }
      return [];
    });
    const tabVisible =
      typeof document === "undefined" || !document.hidden;
    const shouldPrice =
      tabVisible && (manual || !pricesOnRefreshOnly);
    const [scout, stakes, globals] = await Promise.all([
      fetchBlockscoutDeskSnapshot(watchAddr),
      fetchHexStakeSummary(rpcUrl, watchAddr as `0x${string}`),
      fetchHexGlobalFace(rpcUrl),
    ]);
    setHexStakes(stakes);
    if (globals?.ok) {
      setHexGlobal(globals);
      setHexGlobalAt(Date.now());
    } else {
      setHexGlobal(null);
      setHexGlobalAt(null);
    }

    if (shouldPrice && priceAddrs.length > 0) {
      const pricePack = await enrichTokenUsdQuotes(priceAddrs, priceMode, {
        compareSpread: manual,
      });
      quotesRef.current = pricePack.map;
      setPriceHint(
        priceMode === "auto"
          ? `USD · auto → ${pricePack.label}`
          : `USD · ${pricePack.label}`,
      );
    } else if (!tabVisible) {
      setPriceHint(
        Object.keys(quotesRef.current).length > 0
          ? "USD · paused (tab hidden)"
          : "USD · paused",
      );
    } else if (!shouldPrice && Object.keys(quotesRef.current).length > 0) {
      setPriceHint("USD · stale · Refresh for quotes");
    } else if (!shouldPrice) {
      setPriceHint("USD · quiet · Refresh for quotes");
    }

    const priceMap = quotesRef.current;
    const scanOrigin = PULSECHAIN.explorer;
    const bals: WalletWatchBalRow[] = balRows.map((row) => {
      const addr =
        row.coin.id === "pls"
          ? WPLS.toLowerCase()
          : row.coin.address.toLowerCase();
      const quote = priceMap[addr];
      let valueUsd: number | null = null;
      if (quote?.priced && quote.priceUsd != null && row.raw > 0n) {
        const n = Number(formatUnits(row.raw, row.coin.decimals));
        if (Number.isFinite(n)) valueUsd = n * quote.priceUsd;
      }
      const isErc20 =
        row.coin.id !== "pls" &&
        /^0x[a-fA-F0-9]{40}$/.test(row.coin.address) &&
        !/^0x0+$/i.test(row.coin.address);
      const tokenScanUrl =
        isErc20 && !row.zero
          ? explorerTokenUrl(scanOrigin, row.coin.address)
          : null;
      const addressScanUrl =
        row.coin.id === "pls" && !row.zero && watchAddr
          ? explorerAddressUrl(scanOrigin, watchAddr)
          : null;
      return {
        id: row.id,
        symbol: row.symbol,
        logo: row.logo,
        text: row.text,
        zero: row.zero,
        quote,
        valueUsd,
        tokenAddress: isErc20 ? row.coin.address : null,
        tokenScanUrl,
        addressScanUrl,
      };
    });
    setRows(bals);
    const wasEmpty = !hasDataRef.current;
    const bagNonZero = bals.some((b) => !b.zero);
    const rpcOkCount = balRows.filter((b) => b.rpcOk).length;
    const rpcDown = balRows.length > 0 && rpcOkCount === 0;
    hasDataRef.current = bagNonZero || scout.ok;
    if (scout.ok) {
      if (scout.txs.length > 0 || manual) setTxs(scout.txs);
      if (
        manual ||
        wasEmpty ||
        scout.tokenTransfers.length > 0
      ) {
        setXfers(scout.tokenTransfers);
        setXferHasMore(scout.tokenTransferHasMore);
      }
      const softBits = [
        scout.balanceError,
        scout.txError,
        scout.tokenTransferError,
      ].filter(Boolean) as string[];
      const emptyBag =
        !bagNonZero &&
        scout.txs.length === 0 &&
        scout.tokenTransfers.length === 0 &&
        softBits.length === 0;
      let msg: string;
      if (rpcDown) {
        msg = `rpc down · balances unread · scan ${scout.balanceLabel}`;
      } else if (softBits.length > 0) {
        msg = `scan blip · ${softBits.join(" · ")}`;
      } else if (emptyBag) {
        msg = `empty bag · ${scout.balanceLabel} · ${scout.txCountLabel}`;
      } else {
        msg = [
          scout.balanceLabel,
          scout.txCountLabel,
          scout.tokenTransferCountLabel,
        ].join(" · ");
      }
      setStatus(msg);
    } else if (manual || !hasDataRef.current) {
      const msg = rpcDown
        ? `rpc down · scan down · ${scout.error}`
        : bagNonZero
          ? `scan down · balances from rpc`
          : `scan down · ${scout.error}`;
      setStatus(msg);
      if (manual) {
        setTxs([]);
        setXfers([]);
      }
    }
  }, [watchAddr, rpcUrl, priceMode, pricesOnRefreshOnly]);

  useEffect(() => {
    void refresh();
  }, [refresh, tick]);

  useVisibleInterval(() => setTick((t) => t + 1), WALLET_WATCH_POLL_MS);

  return {
    rows,
    txs,
    xfers,
    status,
    priceHint,
    hexStakes,
    hexGlobal,
    hexGlobalAt,
    xferHasMore,
    xferMoreDone,
    loadMoreXfers,
    refresh,
  };
}