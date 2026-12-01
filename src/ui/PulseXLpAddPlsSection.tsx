import type { AddressSource } from "../desk/DeskContext";
import {
  confirmBroadcastLabel,
  lawBroadcastLine,
} from "../wallet/confirmCopy";
import { ClearSignTxSummary, type ClearSignTxLine } from "./ClearSignTxSummary";

type Phase = "idle" | "preview" | "signing" | "done";

export function PulseXLpAddPlsSummary({
  signPreview,
  addressSource,
}: {
  signPreview: ClearSignTxLine[] | null;
  addressSource: AddressSource;
}) {
  if (!signPreview) return null;
  return (
    <ClearSignTxSummary lines={signPreview} addressSource={addressSource} />
  );
}

export function PulseXLpAddPlsActions({
  address,
  addressSource,
  poolOk,
  phase,
  canBroadcast,
  onQuoteRatio,
  onBuildPreview,
  onConfirmSign,
  onClearPreview,
}: {
  address: string | null;
  addressSource: AddressSource;
  poolOk: boolean;
  phase: Phase;
  canBroadcast: boolean;
  onQuoteRatio: () => void;
  onBuildPreview: () => void;
  onConfirmSign: () => void;
  onClearPreview: () => void;
}) {
  return (
    <>
      <button
        type="button"
        disabled={!poolOk}
        onClick={onQuoteRatio}
        title={!poolOk ? "Pick tokens and amount so the pool resolves first" : undefined}
      >
        Quote ratio
      </button>
      {(phase === "preview" || phase === "signing") && canBroadcast ? (
        <button
          type="button"
          className="primary"
          disabled={phase === "signing"}
          onClick={onConfirmSign}
        >
          {confirmBroadcastLabel(addressSource, phase === "signing")}
        </button>
      ) : null}
      {phase === "preview" && !canBroadcast ? (
        <div className="hint law">
          {lawBroadcastLine(addressSource, false) ||
            "Preview only — attach Connect / browser wallet / Anvil #0 to broadcast"}
        </div>
      ) : null}
      {phase === "preview" ? (
        <button type="button" onClick={onClearPreview}>
          Dismiss preview
        </button>
      ) : null}
      <button
        type="button"
        className={phase !== "preview" ? "primary" : undefined}
        disabled={!address || phase === "signing"}
        onClick={onBuildPreview}
        title={
          !address
            ? "Connect a browser wallet or Get address on Trezor first"
            : undefined
        }
      >
        {phase === "signing"
          ? confirmBroadcastLabel(addressSource, true)
          : phase === "done"
            ? "Add again"
            : !address
              ? "Connect wallet first"
              : addressSource === "lab"
                ? "Preview LP calldata"
                : phase === "preview"
                  ? "Rebuild preview"
                  : "Build LP preview"}
      </button>
    </>
  );
}