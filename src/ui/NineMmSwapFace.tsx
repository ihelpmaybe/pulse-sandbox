import {
  formatUnits,
  isNative,
  NINE_MM_V2_ROUTER,
  NINE_MM_V3_SWAP_ROUTER,
} from "../chain/nineMm";
import type { CoinDef } from "../modules/coins";
import {
  ClearSignTxSummary,
  type ClearSignTxLine,
} from "./ClearSignTxSummary";
import { LabRpcChainWarn } from "./LabRpcChainWarn";
import {
  confirmBroadcastLabel,
  lawBroadcastLine,
} from "../wallet/confirmCopy";
import { signerSourceLabel } from "../wallet/signerLabel";
import { TxRiskStrip } from "./TxRiskStrip";
import { useDesk } from "../desk/DeskContext";
import {
  deskBroadcastHint,
  type DeskAddressSource,
} from "../lab/signDeskTx";

type Phase = "idle" | "quoting" | "preview" | "signing" | "done";

type Props = {
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  quoteOut: bigint | null;
  quoteRoute?: "v2" | "v3" | null;
  quoteHint: string | null;
  lastQuoteAge?: string | null;
  quoteWaitSec?: number;
  address: string | null;
  addressSource: string | null | undefined;
  canBroadcast?: boolean;
  phase: Phase;
  signPreview: ClearSignTxLine[] | null;
  error: string | null;
  txHash: string | null;
  onQuote: () => void;
  onConfirmSign: () => void;
  onClearPreview: () => void;
  onSwap: () => void;
};

export function NineMmSwapFace({
  tokenIn,
  tokenOut,
  quoteOut,
  quoteRoute = null,
  quoteHint,
  lastQuoteAge = null,
  quoteWaitSec = 0,
  address,
  addressSource,
  canBroadcast = false,
  phase,
  signPreview,
  error,
  txHash,
  onQuote,
  onConfirmSign,
  onClearPreview,
  onSwap,
}: Props) {
  const { isPulseHome, rpcUrl } = useDesk();
  const broadcastFooter = deskBroadcastHint({
    addressSource: (addressSource ?? null) as DeskAddressSource,
    rpcUrl,
    from: address,
  });
  const previewRoute =
    signPreview?.[signPreview.length - 1]?.label.includes("V3")
      ? "v3"
      : signPreview?.[signPreview.length - 1]?.label.includes("V2")
        ? "v2"
        : quoteRoute;
  const routerAddr =
    previewRoute === "v3" ? NINE_MM_V3_SWAP_ROUTER : NINE_MM_V2_ROUTER;
  const routerLabel = previewRoute === "v3" ? "V3 SwapRouter" : "V2 router";
  const routerShort = `${routerAddr.slice(0, 8)}…${routerAddr.slice(-4)}`;

  return (
    <>
      {lastQuoteAge ? (
        <div className="hint addr-live">last quote · {lastQuoteAge}</div>
      ) : null}
      {quoteOut !== null ? (
        <div className="quote-out">
          ≈ {formatUnits(quoteOut, tokenOut.decimals)} {tokenOut.symbol}
          {previewRoute === "v3"
            ? " · signing V3"
            : previewRoute === "v2"
              ? " · signing V2"
              : quoteRoute === "v3"
                ? " · V3 quote"
                : quoteRoute === "v2"
                  ? " · V2 quote"
                  : null}
          {quoteHint ? ` · ${quoteHint}` : null}
          {isNative(tokenIn) ? " · native PLS → WPLS" : null}
        </div>
      ) : null}

      <LabRpcChainWarn />

      {!address ? (
        <div className="hint warn">
          Connect a wallet in the top bar first (or Practice money) — then preview
        </div>
      ) : (
        <div className="hint addr-live">
          signer {signerSourceLabel(addressSource)} ·{" "}
          {address.slice(0, 8)}…{address.slice(-4)}
        </div>
      )}

      {signPreview ? (
        <>
          <ClearSignTxSummary
            lines={signPreview}
            addressSource={addressSource}
            footer={broadcastFooter}
          />
          <div className="hint addr-live" title={routerAddr}>
            9mm {routerLabel} {routerShort}
          </div>
          <TxRiskStrip
            tokenAddress={tokenOut.address}
            amountHuman={
              quoteOut != null
                ? formatUnits(quoteOut, tokenOut.decimals)
                : null
            }
          />
        </>
      ) : null}

      {error ? <div className="hint err">{error}</div> : null}
      {txHash ? (
        <a
          className="hint addr-live"
          href={`https://scan.pulsechain.com/tx/${txHash}`}
          target="_blank"
          rel="noreferrer"
        >
          tx {txHash.slice(0, 10)}…
        </a>
      ) : null}

      {!isPulseHome ? (
        <div className="hint warn">
          Needs PulseChain — not quoting Ethereum by accident
        </div>
      ) : null}
      <div className="swap-actions">
        <button
          type="button"
          className={phase === "quoting" || quoteWaitSec > 0 ? "busy" : undefined}
          disabled={
            !isPulseHome ||
            phase === "quoting" ||
            phase === "signing" ||
            quoteWaitSec > 0
          }
          onClick={() => void onQuote()}
          title={
            !isPulseHome
              ? "Needs PulseChain — not quoting Ethereum"
              : quoteWaitSec > 0
                ? `Quote cooldown · ${quoteWaitSec}s`
                : undefined
          }
        >
          {phase === "quoting"
            ? "Quoting…"
            : !isPulseHome
              ? "Needs Pulse"
              : quoteWaitSec > 0
                ? `Pacing · ${quoteWaitSec}s`
                : "Quote"}
        </button>
        {(phase === "preview" || phase === "signing") && canBroadcast ? (
          <button
            type="button"
            className={phase === "signing" ? "primary busy" : "primary"}
            disabled={phase === "signing"}
            onClick={() => void onConfirmSign()}
          >
            {confirmBroadcastLabel(addressSource, phase === "signing")}
          </button>
        ) : null}
        {phase === "preview" ? (
          <button type="button" onClick={onClearPreview}>
            Dismiss preview
          </button>
        ) : null}
        <button
          type="button"
          className={phase !== "preview" ? "primary" : undefined}
          disabled={
            !isPulseHome ||
            !address ||
            phase === "quoting" ||
            phase === "signing"
          }
          title={
            !isPulseHome
              ? "Pulse mainnet only"
              : !address
                ? "Connect a browser wallet or Get address on Trezor first"
                : undefined
          }
          onClick={() => void onSwap()}
        >
          {phase === "done"
            ? "Build swap again"
            : !address
              ? "Connect wallet first"
              : addressSource === "lab"
                ? "Preview swap calldata"
                : phase === "preview"
                  ? "Rebuild preview"
                  : "Build swap preview"}
        </button>
      </div>
      <div className="hint law">
        9mm V2+V3 · LP external ·{" "}
        {lawBroadcastLine(addressSource, !!canBroadcast)}
      </div>
    </>
  );
}
