import type { CoinDef } from "../modules/coins";
import { TradeCoinSelect } from "./TradeCoinSelect";

export type PulsexSwapMode = "exactIn" | "exactOut";

type Props = {
  coins: CoinDef[];
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  swapMode: PulsexSwapMode;
  amountHuman: string;
  slippageBps: number;
  onTokenInChange: (id: string) => void;
  onTokenOutChange: (id: string) => void;
  onAmountChange: (value: string) => void;
  onSlippageChange: (bps: number) => void;
  onSwapModeChange: (mode: PulsexSwapMode) => void;
  onFlip: () => void;
  feeOnTransfer?: boolean;
  onFeeOnTransferChange?: (value: boolean) => void;
};

/** PulseX trade — swap row + amount + slippage (extracted from PulseXTradePanel). */
export function TradeSwapInputs({
  coins,
  tokenIn,
  tokenOut,
  swapMode,
  amountHuman,
  slippageBps,
  onTokenInChange,
  onTokenOutChange,
  onAmountChange,
  onSlippageChange,
  onSwapModeChange,
  onFlip,
  feeOnTransfer,
  onFeeOnTransferChange,
}: Props) {
  const amountCoin = swapMode === "exactIn" ? tokenIn : tokenOut;

  return (
    <>
      <label className="swap-mode-label">
        Swap mode
        <select
          value={swapMode}
          onChange={(e) =>
            onSwapModeChange(e.target.value as PulsexSwapMode)
          }
        >
          <option value="exactIn">Exact in (amount you sell)</option>
          <option value="exactOut">Exact out (amount you receive)</option>
        </select>
      </label>

      <div className="swap-row">
        <label>
          From
          <TradeCoinSelect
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
          <TradeCoinSelect
            coins={coins}
            value={tokenOut.id}
            excludeId={tokenIn.id}
            onChange={onTokenOutChange}
          />
        </label>
      </div>

      <label className="amount-label">
        Amount ({amountCoin.symbol})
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
          value={slippageBps}
          onChange={(e) => onSlippageChange(Number(e.target.value))}
        >
          <option value={50}>0.5%</option>
          <option value={100}>1%</option>
          <option value={300}>3%</option>
        </select>
      </label>

      {swapMode === "exactOut" ? (
        <div className="hint law">
          Exact out · you set what you receive; quote is what you must sell
        </div>
      ) : null}
      {swapMode === "exactIn" && onFeeOnTransferChange ? (
        <label className="ww-quiet fot-label">
          <input
            type="checkbox"
            checked={feeOnTransfer === true}
            onChange={(e) => onFeeOnTransferChange(e.target.checked)}
          />
          Fee-on-transfer · uses supporting swap (off = normal exact-in)
        </label>
      ) : null}
      {swapMode === "exactIn" && feeOnTransfer ? (
        <div className="hint law">
          Clear-sign will say SupportingFeeOnTransfer — not the normal swap
        </div>
      ) : null}
    </>
  );
}