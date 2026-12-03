import { useCallback, useEffect, useMemo } from "react";
import { useReactFlow } from "@xyflow/react";
import {
  DEFAULT_PORTFOLIO_VENUE,
  PULSE_PORTFOLIO,
  portfolioOpenUrl,
  portfolioVenueById,
  writeLastPortfolioVenueId,
} from "../modules/portfolio";
import type { WalletWatchNodeData } from "../modules/wallet-watch";
import { useDesk } from "../desk/DeskContext";
import { WalletWatchBalances } from "./WalletWatchBalances";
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
import { useWatchRefreshGate } from "./useWatchRefreshGate";
import { useWalletWatchRefresh } from "./useWalletWatchRefresh";
import { WalletActionsPanel } from "./WalletActionsPanel";
import { WalletAllowancesFold } from "./WalletAllowancesFold";
import { VouchStakeFold } from "./VouchStakeFold";
import { ReceiveQrFace } from "./ReceiveQrFace";
import {
  isWatchAddr,
  overrideChecksumWarn,
} from "./walletWatchUtils";

type Props = {
  nodeId: string;
  data: WalletWatchNodeData;
};

export function WalletWatchPanel({ nodeId, data }: Props) {
  const { updateNodeData, getNodes, setNodes, setEdges } = useReactFlow();
  const { address: deskAddress, rpcUrl, addressSource } = useDesk();
  const refreshWaitSec = useWatchRefreshGate();
  const priceMode = data.priceEnrichSource ?? "auto";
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

  const {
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
  } = useWalletWatchRefresh(
    watchAddr,
    rpcUrl,
    priceMode,
    pricesOnRefreshOnly,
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

  const exportBagCsv = useCallback(() => {
    downloadWalletWatchCsv(rows, watchAddr, hexStakes, sourceChip);
  }, [rows, watchAddr, hexStakes, sourceChip]);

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
      <WalletWatchStatus status={status} priceHint={priceHint} />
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
        <summary>Send or approve with the desk signer</summary>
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
