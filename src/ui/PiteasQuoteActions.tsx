import { canAnvilSimBroadcast } from "../lab/anvilSimBroadcast";
import { confirmBroadcastLabel } from "../wallet/confirmCopy";
import { useDesk } from "../desk/DeskContext";

type Phase = "idle" | "quoting" | "preview" | "signing" | "done";

type Props = {
  address: string | null;
  addressSource: string | null | undefined;
  canBroadcast?: boolean;
  phase: Phase;
  quoted: boolean;
  quoteWaitSec: number;
  onQuote: () => void;
  onConfirmSign: () => void;
  onClearPreview: () => void;
  onSwap: () => void;
};

/** Piteas quote / preview / sign action row (extracted from sign face). */
export function PiteasQuoteActions({
  address,
  addressSource,
  canBroadcast = false,
  phase,
  quoted,
  quoteWaitSec,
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
  return (
    <div className="swap-actions">
      {!isPulseHome ? (
        <div className="hint warn">
          Piteas quotes are available on PulseChain.
        </div>
      ) : null}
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
            ? "Quotes are unavailable on this desk network"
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
          disabled={!isPulseHome || phase === "signing" || !quoted}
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
          !quoted ||
          phase === "quoting" ||
          phase === "signing"
        }
        title={
          !isPulseHome
            ? "Pulse mainnet only"
            : !address
              ? "Set a desk address to build the preview"
              : !quoted
                ? "Get a quote first"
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
  );
}
