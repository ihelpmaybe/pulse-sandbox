import type { CoinDef } from "../modules/coins";
import type { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { PulseXLpTokenSelect } from "./PulseXLpTokenSelect";

type Flow = ReturnType<typeof useClearSignFlow>;

export function PulseXLpTokenPairTokenB({
  tokens,
  tokenBId,
  onTokenBIdChange,
}: {
  tokens: CoinDef[];
  tokenBId: string;
  onTokenBIdChange: (id: string) => void;
}) {
  return (
    <label>
      Token B
      <PulseXLpTokenSelect
        tokens={tokens}
        value={tokenBId}
        onChange={onTokenBIdChange}
      />
    </label>
  );
}

export function PulseXLpTokenPairAmountB({
  symbol,
  tokenBHuman,
  onTokenBHumanChange,
}: {
  symbol: string;
  tokenBHuman: string;
  onTokenBHumanChange: (v: string) => void;
}) {
  return (
    <label className="amount-label">
      {symbol}
      <input
        value={tokenBHuman}
        onChange={(e) => onTokenBHumanChange(e.target.value)}
        inputMode="decimal"
        placeholder="0.0"
      />
    </label>
  );
}

export function PulseXLpTokenPairFeedback({ addPairFlow }: { addPairFlow: Flow }) {
  if (!addPairFlow.preview) return null;
  return (
    <ClearSignTxSummary
      lines={addPairFlow.preview}
      addressSource={addPairFlow.addressSource}
      footer={addPairFlow.hint}
    />
  );
}

export function PulseXLpTokenPairActions({
  address,
  hasTokenPair,
  addPairFlow,
  onQuoteRatio,
  onBuildPreview,
}: {
  address: string | null;
  hasTokenPair: boolean;
  addPairFlow: Flow;
  onQuoteRatio: () => void;
  onBuildPreview: () => void;
}) {
  return (
    <>
      <button type="button" disabled={!hasTokenPair} onClick={onQuoteRatio}>
        Quote ratio
      </button>
      <button
        type="button"
        disabled={!address || !hasTokenPair}
        onClick={onBuildPreview}
      >
        Build LP preview
      </button>
      {addPairFlow.preview ? (
        <>
          <button
            type="button"
            className="primary"
            disabled={
              !addPairFlow.canBroadcast || addPairFlow.phase === "signing"
            }
            onClick={(event) => void addPairFlow.confirm(event.nativeEvent)}
          >
            {addPairFlow.phase === "signing"
              ? addPairFlow.signingFace ?? "Signing…"
              : "Confirm"}
          </button>
          <button type="button" onClick={addPairFlow.cancel}>
            Cancel
          </button>
        </>
      ) : null}
    </>
  );
}