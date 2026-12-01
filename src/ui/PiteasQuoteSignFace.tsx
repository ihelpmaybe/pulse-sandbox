import {
  ClearSignTxSummary,
  type ClearSignTxLine,
} from "./ClearSignTxSummary";
import { LabRpcChainWarn } from "./LabRpcChainWarn";
import { PiteasQuoteActions } from "./PiteasQuoteActions";
import { lawBroadcastLine } from "../wallet/confirmCopy";
import { signerSourceLabel } from "../wallet/signerLabel";
import { TxRiskStrip } from "./TxRiskStrip";
import {
  deskBroadcastHint,
  type DeskAddressSource,
} from "../lab/signDeskTx";

type Phase = "idle" | "quoting" | "preview" | "signing" | "done";

type Props = {
  rpcUrl: string | null;
  address: string | null;
  addressSource: string | null | undefined;
  canBroadcast?: boolean;
  phase: Phase;
  quoted: boolean;
  quoteWaitSec: number;
  lastQuoteAge?: string | null;
  /** Sticky until next quote — hours-003 */
  lastRouter?: string | null;
  signPreview: ClearSignTxLine[] | null;
  error: string | null;
  txHash: string | null;
  tokenOutAddress?: string | null;
  amountHuman?: string | null;
  onQuote: () => void;
  onConfirmSign: () => void;
  onClearPreview: () => void;
  onSwap: () => void;
};

export function PiteasQuoteSignFace({
  rpcUrl,
  address,
  addressSource,
  canBroadcast = false,
  phase,
  quoted,
  quoteWaitSec,
  lastQuoteAge = null,
  lastRouter = null,
  signPreview,
  error,
  txHash,
  tokenOutAddress = null,
  amountHuman = null,
  onQuote,
  onConfirmSign,
  onClearPreview,
  onSwap,
}: Props) {
  const broadcastFooter = deskBroadcastHint({
    addressSource: (addressSource ?? null) as DeskAddressSource,
    rpcUrl: rpcUrl ?? "",
    from: address,
  });
  return (
    <>
      {lastQuoteAge ? (
        <div className="hint addr-live">last quote · {lastQuoteAge}</div>
      ) : null}
      {lastRouter ? (
        <div className="hint addr-live" title={lastRouter}>
          last router {lastRouter.slice(0, 8)}…{lastRouter.slice(-4)} · holds
          until next quote
        </div>
      ) : null}
      {rpcUrl ? (
        <div className="hint addr-live">
          desk rpc {rpcUrl.replace(/^https?:\/\//, "").slice(0, 28)}…
        </div>
      ) : null}

      <LabRpcChainWarn />

      {address ? (
        <div className="hint addr-live">
          signer {signerSourceLabel(addressSource)} ·{" "}
          {address.slice(0, 8)}…{address.slice(-4)}
        </div>
      ) : (
        <div className="hint warn">
          Connect a wallet in the top bar first (or Practice money) — then preview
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
            tokenAddress={tokenOutAddress}
            amountHuman={amountHuman}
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

      <PiteasQuoteActions
        address={address}
        addressSource={addressSource}
        canBroadcast={canBroadcast}
        phase={phase}
        quoted={quoted}
        quoteWaitSec={quoteWaitSec}
        onQuote={onQuote}
        onConfirmSign={onConfirmSign}
        onClearPreview={onClearPreview}
        onSwap={onSwap}
      />
      <div className="hint law">
        sdk.piteas.io · ~10/min ·{" "}
        {lawBroadcastLine(addressSource, !!canBroadcast) ||
          "methodParameters calldata"}
      </div>
    </>
  );
}