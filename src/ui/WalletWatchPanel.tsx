import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { PULSECHAIN } from "../modules/pulsechain";
import { PULSE_COINS } from "../modules/coins";
import {
  DEFAULT_PORTFOLIO_VENUE,
  PULSE_PORTFOLIO,
  portfolioOpenUrl,
  portfolioVenueById,
  writeLastPortfolioVenueId,
} from "../modules/portfolio";
import { WALLET_WATCH_POLL_MS } from "../modules/wallet-watch";
import type { WalletWatchNodeData } from "../modules/wallet-watch";
import { useDesk } from "../desk/DeskContext";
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
import type { WalletWatchPriceSource } from "../modules/wallet-watch";
import { WPLS } from "../chain/pulsex";
import {
  fetchHexGlobalFace,
  type HexGlobalFace,
} from "../chain/hexGlobal";
import { fetchHexStakeSummary, type HexStakeSummary } from "../chain/hexStakes";
import {
  WalletWatchBalances,
  type WalletWatchBalRow,
} from "./WalletWatchBalances";
import { WalletWatchTxs } from "./WalletWatchTxs";
import { WalletWatchHex } from "./WalletWatchHex";
import { WalletWatchControls } from "./WalletWatchControls";
import { WalletWatchStatus } from "./WalletWatchStatus";
import { WalletWatchTshareStrip } from "./WalletWatchTshareStrip";
import { downloadWalletWatchCsv } from "./walletWatchCsv";
import { walletWatchSourceChip } from "./walletWatchSource";
import {
  readHideZeroSession,
  writeHideZeroSession,
} from "./walletWatchHideZero";
import {
  readOverrideSession,
  writeOverrideSession,
} from "./walletWatchOverride";
import {
  useWatchRefreshGate,
  WATCH_MANUAL_REFRESH_KEY,
} from "./useWatchRefreshGate";
import { WalletActionsPanel } from "./WalletActionsPanel";
import { WalletAllowancesFold } from "./WalletAllowancesFold";
import { VouchStakeFold } from "./VouchStakeFold";
import { ReceiveQrFace } from "./ReceiveQrFace";
import {
  fmtWatchBal,
  isWatchAddr,
  overrideChecksumWarn,
  xferRowKey,
} from "./walletWatchUtils";

type Props = {
  nodeId: string;
  data: WalletWatchNodeData;
};

const WATCH_COINS = PULSE_COINS.filter(
  (c) => c.tags?.includes("core") || c.id === "pls",
);

export function WalletWatchPanel({ nodeId, data }: Props) {
  const { updateNodeData, getNodes, setNodes, setEdges } = useReactFlow();
  const { address: deskAddress, rpcUrl, addressSource } = useDesk();
  const refreshWaitSec = useWatchRefreshGate();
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
  const statusRef = useRef("idle");
  const hasDataRef = useRef(false);
  const quotesRef = useRef<Record<string, TokenUsdQuote>>({});
  const priceMode: WalletWatchPriceSource =
    data.priceEnrichSource ?? "auto";
  const pricesOnRefreshOnly = data.pricesOnRefreshOnly ?? false;
  const hideZero = data.hideZeroBalances ?? false;

  const override = data.overrideAddress?.trim() ?? "";
  const checksumWarn = useMemo(
    () => overrideChecksumWarn(override),
    [override],
  );
  const venueId = data.portfolioVenueId || DEFAULT_PORTFOLIO_VENUE.id;
  const venue = portfolioVenueById(venueId);

  const watchAddr = useMemo(() => {
    if (isWatchAddr(override)) return override.trim();
    if (deskAddress && isWatchAddr(deskAddress)) return deskAddress;
    return null;
  }, [override, deskAddress]);

  const overrideActive = isWatchAddr(override);
  const sourceChip = useMemo(
    () => walletWatchSourceChip(overrideActive, addressSource),
    [overrideActive, addressSource],
  );

  useEffect(() => {
    const ss = readHideZeroSession();
    if (ss != null && ss !== (data.hideZeroBalances ?? false)) {
      updateNodeData(nodeId, { hideZeroBalances: ss });
    }
  }, [data.hideZeroBalances, nodeId, updateNodeData]);

  useEffect(() => {
    const saved = readOverrideSession(nodeId);
    const current = data.overrideAddress ?? "";
    if (saved != null && saved !== current) {
      updateNodeData(nodeId, { overrideAddress: saved });
      return;
    }
    if (current) writeOverrideSession(nodeId, current);
  }, [data.overrideAddress, nodeId, updateNodeData]);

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

  const exportBagCsv = useCallback(() => {
    downloadWalletWatchCsv(rows, watchAddr, hexStakes, sourceChip);
  }, [rows, watchAddr, hexStakes, sourceChip]);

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
      const msg = "set desk address (or paste override)";
      statusRef.current = msg;
      setStatus(msg);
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
    // Pause USD quotes while tab hidden (interval already gated; harden refresh).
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
      statusRef.current = msg;
      setStatus(msg);
    } else if (manual || !hasDataRef.current) {
      const msg = rpcDown
        ? `rpc down · scan down · ${scout.error}`
        : bagNonZero
          ? `scan down · balances from rpc`
          : `scan down · ${scout.error}`;
      statusRef.current = msg;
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

  const attachVenue = useCallback(
    (nextId: string) => {
      updateNodeData(nodeId, { portfolioVenueId: nextId });
      writeLastPortfolioVenueId(nextId);
      const portfolio = getNodes().find((n) => n.id === PULSE_PORTFOLIO.id);
      if (portfolio) {
        updateNodeData(PULSE_PORTFOLIO.id, { venueId: nextId });
      }
    },
    [getNodes, nodeId, updateNodeData],
  );

  const ensurePortfolioOnDesk = useCallback(() => {
    const nodes = getNodes();
    if (nodes.some((n) => n.id === PULSE_PORTFOLIO.id)) return;
    const watch = nodes.find((n) => n.id === nodeId);
    const pos = watch?.position ?? { x: 40, y: 320 };
    setNodes((nds) => [
      ...nds,
      {
        id: PULSE_PORTFOLIO.id,
        type: PULSE_PORTFOLIO.type,
        position: { x: pos.x + 340, y: pos.y },
        data: {
          label: PULSE_PORTFOLIO.label,
          law: PULSE_PORTFOLIO.law,
          venueId,
        },
        deletable: true,
      },
    ]);
    setEdges((eds) => {
      if (eds.some((e) => e.id === "e-watch-portfolio")) return eds;
      return [
        ...eds,
        {
          id: "e-watch-portfolio",
          source: nodeId,
          target: PULSE_PORTFOLIO.id,
          sourceHandle: "out",
          targetHandle: "in",
          animated: true,
        },
      ];
    });
  }, [getNodes, nodeId, setEdges, setNodes, venueId]);

  const openAttached = useCallback(() => {
    ensurePortfolioOnDesk();
    const url = portfolioOpenUrl(venue, watchAddr);
    window.open(url, "_blank", "noopener,noreferrer");
  }, [ensurePortfolioOnDesk, venue, watchAddr]);

  const hexShareOnStrip = hexGlobal?.ok === true;

  return (
    <div className="wallet-watch nodrag nowheel">
      <WalletWatchControls
        override={override}
        checksumWarn={checksumWarn}
        venueId={venueId}
        watchAddr={watchAddr}
        sourceChip={sourceChip}
        priceMode={priceMode}
        pricesOnRefreshOnly={pricesOnRefreshOnly}
        hideZero={hideZero}
        rows={rows}
        venueLabel={venue.label}
        venueAddressUrl={Boolean(venue.addressUrl)}
        refreshWaitSec={refreshWaitSec}
        onOverrideChange={(value) => {
          writeOverrideSession(nodeId, value);
          updateNodeData(nodeId, { overrideAddress: value });
        }}
        onOverrideClear={() => {
          writeOverrideSession(nodeId, "");
          updateNodeData(nodeId, { overrideAddress: "" });
        }}
        onVenueChange={attachVenue}
        onOpenAttached={openAttached}
        onPriceModeChange={(mode) =>
          updateNodeData(nodeId, { priceEnrichSource: mode })
        }
        onPricesOnRefreshOnlyChange={(value) =>
          updateNodeData(nodeId, { pricesOnRefreshOnly: value })
        }
        onHideZeroChange={(value) => {
          writeHideZeroSession(value);
          updateNodeData(nodeId, { hideZeroBalances: value });
        }}
        onRefresh={() => void refresh(true)}
        onExportCsv={exportBagCsv}
      />
      <WalletWatchStatus status={status} priceHint={priceHint} />
      <WalletWatchTshareStrip hexGlobal={hexGlobal} hexGlobalAt={hexGlobalAt} />
      <WalletWatchBalances rows={rows} hideZero={hideZero} />
      {watchAddr && isWatchAddr(watchAddr) ? (
        <details className="wallet-actions-fold">
          <summary>Receive / QR (watched)</summary>
          <div className="desk-signer-receive nodrag">
            <ReceiveQrFace
              address={watchAddr}
              hint={
                overrideActive
                  ? "QR is the override watch address — not necessarily your desk signer."
                  : addressSource === "trezor"
                    ? "Phone → CEX → scan → send to this watched Trezor address."
                    : "Phone can scan this watched address to send."
              }
            />
          </div>
        </details>
      ) : null}
      <details className="wallet-actions-fold">
        <summary>Send / approve (clear-sign)</summary>
        <WalletActionsPanel onDone={() => void refresh(true)} />
      </details>
      {watchAddr && isWatchAddr(watchAddr) ? (
        <details className="wallet-actions-fold">
          <summary>Allowances · batch revoke</summary>
          <WalletAllowancesFold watchAddress={watchAddr as `0x${string}`} />
        </details>
      ) : null}
      <details className="wallet-actions-fold">
        <summary>Vouch · PLS → vPLS</summary>
        <VouchStakeFold />
      </details>
      <WalletWatchTxs
        txs={txs}
        xfers={xfers}
        xferHasMore={xferHasMore}
        xferMoreDone={xferMoreDone}
        onLoadMoreXfers={loadMoreXfers}
      />
      <WalletWatchHex
        hexStakes={hexStakes}
        hexGlobal={hexGlobal}
        hexGlobalAt={hexGlobalAt}
        shareOnMainStrip={hexShareOnStrip}
      />
    </div>
  );
}
