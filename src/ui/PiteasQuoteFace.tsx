import { formatUnits, isNative } from "../chain/piteas";
import type { CoinDef } from "../modules/coins";

type Props = {
  lawHint: string;
  coins: CoinDef[];
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountHuman: string;
  slippagePct: number;
  quoteOut: bigint | null;
  routeHint: string | null;
  onTokenInChange: (id: string) => void;
  onTokenOutChange: (id: string) => void;
  onFlip: () => void;
  onAmountChange: (value: string) => void;
  onSlippageChange: (pct: number) => void;
};

export function PiteasQuoteFace({
  lawHint,
  coins,
  tokenIn,
  tokenOut,
  amountHuman,
  slippagePct,
  quoteOut,
  routeHint,
  onTokenInChange,
  onTokenOutChange,
  onFlip,
  onAmountChange,
  onSlippageChange,
}: Props) {
  return (
    <>
      <div className="hint law">{lawHint}</div>

      <div className="swap-row">
        <label>
          From
          <CoinSelect
            coins={coins}
            value={tokenIn.id}
            excludeId={tokenOut.id}
            onChange={onTokenInChange}
          />
        </label>
        <button type="button" className="flip" onClick={onFlip} title="Flip">
          ↔
        </button>
        <label>
          To
          <CoinSelect
            coins={coins}
            value={tokenOut.id}
            excludeId={tokenIn.id}
            onChange={onTokenOutChange}
          />
        </label>
      </div>

      <label className="amount-label">
        Amount ({tokenIn.symbol})
        <input
          value={amountHuman}
          onChange={(e) => onAmountChange(e.target.value)}
          inputMode="decimal"
          placeholder="0.0"
        />
      </label>

      <label className="slip-label">
        Slippage
        <select
          value={slippagePct}
          onChange={(e) => onSlippageChange(Number(e.target.value))}
        >
          <option value={0.5}>0.5%</option>
          <option value={1}>1%</option>
          <option value={3}>3%</option>
        </select>
      </label>

      {quoteOut !== null ? (
        <div className="quote-out">
          ≈ {formatUnits(quoteOut, tokenOut.decimals)} {tokenOut.symbol}
          {routeHint ? ` · ${routeHint}` : null}
          {isNative(tokenIn) ? " · native PLS in" : " · approve router if needed"}
        </div>
      ) : null}
    </>
  );
}

function CoinSelect({
  coins,
  value,
  excludeId,
  onChange,
}: {
  coins: CoinDef[];
  value: string;
  excludeId?: string;
  onChange: (id: string) => void;
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {coins
        .filter((c) => c.id !== excludeId)
        .map((c) => (
          <option key={c.id} value={c.id}>
            {c.symbol}
          </option>
        ))}
    </select>
  );
}