import { formatUnits, isNative, PULSEX_V2_ROUTER } from "../chain/pulsex";
import { maxExactOutInput } from "../chain/pulsexExactOut";
import type { PulsexSwapMode } from "./TradeSwapInputs";
import { formatAgeLabel } from "./useQuoteGate";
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
import { canAnvilSimBroadcast } from "../lab/anvilSimBroadcast";
import {
  deskBroadcastHint,
  type DeskAddressSource,
} from "../lab/signDeskTx";

type Phase = "idle" | "quoting" | "preview" | "signing" | "done";

type FeeLegs = {
  poolFeeBps: number;
  poolFeeApprox: bigint;
  gasWei: bigint | null;
};

type Props = {
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  swapMode: PulsexSwapMode;
  quoteOut: bigint | null;
  quoteIn: bigint | null;
  feeLegs: FeeLegs | null;
  gasEstimateAt?: number | null;
  quoteWaitSec?: number;
  /** Node lastQuote stamp age — parity with Trade Recheck line. */
  lastQuoteAge?: string | null;
  slippageBps?: number;
  /** False when amount or coins changed since last quote; sign waits. */
  quoteFresh?: boolean;
  address: string | null;
  addressSource: string | null | undefined;
  /** Anvil Test HD #0 or device Connect — show broadcast button */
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

export function PulseXTradeQuoteFace({
  tokenIn,
  tokenOut,
  swapMode,
  quoteOut,
  quoteIn,
  feeLegs,
  gasEstimateAt = null,
  quoteWaitSec = 0,
  lastQuoteAge = null,
  slippageBps = 100,
  quoteFresh = true,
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
  const anvilSim =
    addressSource === "lab" &&
    canBroadcast &&
    canAnvilSimBroadcast(rpcUrl, address);
  const broadcastFooter = deskBroadcastHint({
    addressSource: (addressSource ?? null) as DeskAddressSource,
    rpcUrl,
    from: address,
  });
  const gasAge =
    gasEstimateAt != null ? formatAgeLabel(gasEstimateAt) : null;
  const routerShort = `${PULSEX_V2_ROUTER.slice(0, 8)}…${PULSEX_V2_ROUTER.slice(-4)}`;
  const safeSlippageBps = Number.isFinite(slippageBps)
    ? Math.max(0, Math.min(10_000, Math.round(slippageBps)))
    : 0;
  const slipPct = safeSlippageBps / 100;
  const maxIn =
    quoteIn === null ? null : maxExactOutInput(quoteIn, safeSlippageBps);
  const slipOut =
    quoteOut != null ? (quoteOut * BigInt(safeSlippageBps)) / 10_000n : null;
  const minOut =
    quoteOut != null && slipOut != null ? quoteOut - slipOut : null;

  return (
    <>
      {!isPulseHome ? (
        <div className="hint warn">
          Needs PulseChain — not quoting Ethereum by accident
        </div>
      ) : null}
      {lastQuoteAge ? (
        <div className="hint addr-live">last quote · {lastQuoteAge}</div>
      ) : null}
      {!quoteFresh ? (
        <div className="hint warn">
          Quote stale — amount or coins changed. Quote again before sign.
        </div>
      ) : null}
      {error ? <div className="hint err">{error}</div> : null}
      {swapMode === "exactIn" && quoteOut !== null ? (
        <>
          <div className="quote-out">
            ≈ {formatUnits(quoteOut, tokenOut.decimals)} {tokenOut.symbol}
            {isNative(tokenIn) ? " · native PLS in" : " · ERC-20 path"}
          </div>
          {slipOut != null && minOut != null ? (
            <div className="hint law">
              Slip {safeSlippageBps} bps ({slipPct}%) · might lose ≈{" "}
              {formatUnits(slipOut, tokenOut.decimals)} {tokenOut.symbol} · min{" "}
              {formatUnits(minOut, tokenOut.decimals)} {tokenOut.symbol}
            </div>
          ) : null}
          {feeLegs ? (
            <div className="hint fee-legs">
              fee legs · pool {feeLegs.poolFeeBps} bps (~
              {formatUnits(feeLegs.poolFeeApprox, tokenIn.decimals)}{" "}
              {tokenIn.symbol})
              {feeLegs.gasWei !== null && feeLegs.gasWei > 0n
                ? ` · gas ~${feeLegs.gasWei.toString()} wei`
                : address && phase === "quoting"
                  ? " · gas…"
                  : null}
              {gasAge != null ? ` · gas ${gasAge}` : null}
            </div>
          ) : null}
        </>
      ) : null}
      {swapMode === "exactOut" && quoteIn !== null && maxIn !== null ? (
        <>
          <div className="quote-out">
            ≈ {formatUnits(quoteIn, tokenIn.decimals)} {tokenIn.symbol} in
            {isNative(tokenIn)
              ? " · quoted PLS before slippage allowance"
              : " · ERC-20 path"}
          </div>
          <div className="hint law">
            Slippage {slipPct}% · up to{" "}
            {formatUnits(maxIn - quoteIn, tokenIn.decimals, tokenIn.decimals)}{" "}
            {tokenIn.symbol} extra · maximum input{" "}
            {formatUnits(maxIn, tokenIn.decimals, tokenIn.decimals)} {tokenIn.symbol}
          </div>
          {feeLegs ? (
            <div className="hint fee-legs">
              fee legs · pool {feeLegs.poolFeeBps} bps (~
              {formatUnits(feeLegs.poolFeeApprox, tokenIn.decimals)}{" "}
              {tokenIn.symbol})
              {feeLegs.gasWei !== null && feeLegs.gasWei > 0n
                ? ` · gas ~${feeLegs.gasWei.toString()} wei`
                : address && phase === "quoting"
                  ? " · gas…"
                  : null}
              {gasAge != null ? ` · gas ${gasAge}` : null}
            </div>
          ) : null}
        </>
      ) : null}

      <LabRpcChainWarn />

      {!address ? (
        <div className="hint warn">
          Set a desk address to preview a quoted swap.
        </div>
      ) : (
        <div className="hint addr-live">
          signer{" "}
          {signerSourceLabel(addressSource)} · {address.slice(0, 8)}…
          {address.slice(-4)}
        </div>
      )}

      {signPreview ? (
        <>
          <ClearSignTxSummary
            lines={signPreview}
            addressSource={addressSource}
            footer={broadcastFooter}
          />
          <TxRiskStrip
            tokenAddress={
              isNative(tokenOut) ? tokenIn.address : tokenOut.address
            }
            amountHuman={null}
          />
          <div className="hint addr-live" title={PULSEX_V2_ROUTER}>
            Router02 {routerShort}
          </div>
        </>
      ) : null}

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
            disabled={!isPulseHome || phase === "signing" || !quoteFresh}
            title={!quoteFresh ? "Quote again — this preview is stale" : undefined}
            onClick={() => void onConfirmSign()}
          >
            {confirmBroadcastLabel(
              addressSource,
              phase === "signing",
              undefined,
              anvilSim,
            )}
          </button>
        ) : null}
        {phase === "preview" || phase === "signing" ? (
          <button
            type="button"
            disabled={phase === "signing"}
            onClick={onClearPreview}
          >
            Dismiss preview
          </button>
        ) : null}
        <button
          type="button"
          className={phase !== "preview" ? "primary" : undefined}
          disabled={
            !isPulseHome ||
            !address ||
            !quoteFresh ||
            phase === "quoting" ||
            phase === "signing"
          }
          title={
            !isPulseHome
              ? "Pulse mainnet only"
              : !address
                ? "Set a desk address to build the preview"
                : !quoteFresh
                  ? "Quote again first — amount or coins changed"
                  : undefined
          }
          onClick={() => void onSwap()}
        >
          {phase === "done"
            ? "Build swap again"
            : !address
              ? "Address needed for preview"
              : addressSource === "lab"
                ? "Preview swap calldata"
                : phase === "preview"
                  ? "Rebuild preview"
                  : "Build swap preview"}
        </button>
      </div>
      <div className="hint law">
        PulseX V2 Router02 · {lawBroadcastLine(addressSource, !!canBroadcast)}
      </div>
    </>
  );
}
