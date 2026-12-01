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
  const { isPulseHome } = useDesk();
  return (
    <div className="swap-actions">
      {!isPulseHome ? (
        <div className="hint warn">
          Needs PulseChain — not quoting Ethereum by accident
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
          !quoted ||
          phase === "quoting" ||
          phase === "signing"
        }
        title={
          !isPulseHome
            ? "Pulse mainnet only"
            : !address
              ? "Connect a browser wallet or Get address on Trezor first"
              : !quoted
                ? "Get a quote first"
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
  );
}