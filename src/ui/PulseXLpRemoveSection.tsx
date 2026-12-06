import type { useClearSignFlow } from "../lab/clearSignFlow";
import {
  confirmBroadcastLabel,
  lawBroadcastLine,
} from "../wallet/confirmCopy";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type Flow = ReturnType<typeof useClearSignFlow>;

export function PulseXLpRemoveAmount({ lpHuman, onLpHumanChange }: {
  lpHuman: string;
  onLpHumanChange: (v: string) => void;
}) {
  return (
    <label className="amount-label">
      LP tokens
      <input
        value={lpHuman}
        onChange={(e) => onLpHumanChange(e.target.value)}
        inputMode="decimal"
        placeholder="0.0"
      />
    </label>
  );
}

export function PulseXLpRemoveFeedback({ removeFlow }: { removeFlow: Flow }) {
  return (
    <>
      {removeFlow.preview ? (
        <ClearSignTxSummary
          lines={removeFlow.preview}
          addressSource={removeFlow.addressSource}
          footer={removeFlow.hint}
        />
      ) : null}
    </>
  );
}

export function PulseXLpRemoveTxHashes({ removeFlow }: { removeFlow: Flow }) {
  if (removeFlow.txHashes.length === 0) return null;
  return (
    <div className="hint">
      tx {removeFlow.txHashes.map((h) => h.slice(0, 10)).join(" · ")}…
    </div>
  );
}

export function PulseXLpRemoveActions({
  address,
  poolOk,
  removeFlow,
  onPreviewRemove,
}: {
  address: string | null;
  poolOk: boolean;
  removeFlow: Flow;
  onPreviewRemove: () => void;
}) {
  return (
    <>
      <button
        type="button"
        disabled={!address || !poolOk}
        onClick={onPreviewRemove}
      >
        Preview remove
      </button>
      {removeFlow.preview ? (
        <>
          {!removeFlow.canBroadcast ? (
            <div className="hint law">
              {removeFlow.hint ||
                lawBroadcastLine(removeFlow.addressSource, false) ||
                "Preview only — attach a live signer to broadcast"}
            </div>
          ) : null}
          <button
            type="button"
            className="primary"
            disabled={
              !removeFlow.canBroadcast || removeFlow.phase === "signing"
            }
            onClick={(event) => void removeFlow.confirm(event.nativeEvent)}
            title={
              !removeFlow.canBroadcast ? removeFlow.hint ?? undefined : undefined
            }
          >
            {confirmBroadcastLabel(
              removeFlow.addressSource,
              removeFlow.phase === "signing",
            )}
          </button>
          <button type="button" onClick={removeFlow.cancel}>
            Cancel
          </button>
        </>
      ) : null}
    </>
  );
}