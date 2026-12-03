import { useCallback, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import {
  CHANGENOW_PRESETS,
  getCachedChangeNowLimits,
  quoteChangeNow,
  type ChangeNowPresetId,
  type ChangeNowQuoteOk,
} from "../chain/changenow";
import {
  buildOnrampFeeHop,
  parseOnrampFees,
  type OnrampNodeData,
} from "../modules/onramp";
import { useQuoteGate } from "./useQuoteGate";

type Props = {
  nodeId: string;
  data: OnrampNodeData;
};

function formatLimitsAge(at: number): string {
  const s = Math.max(0, Math.floor((Date.now() - at) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

function amountOutOfBand(
  amountHuman: string,
  minAmount: string | undefined,
  maxAmount: string | undefined,
): string | null {
  const amt = Number(amountHuman.trim());
  if (!Number.isFinite(amt) || amt <= 0) return null;
  const min = minAmount?.trim() ? Number(minAmount) : NaN;
  const max = maxAmount?.trim() ? Number(maxAmount) : NaN;
  if (Number.isFinite(min) && amt < min) {
    return `below min (${minAmount})`;
  }
  if (Number.isFinite(max) && amt > max) {
    return `above max (${maxAmount})`;
  }
  return null;
}

export function ChangeNowQuotePanel({ nodeId, data }: Props) {
  const { updateNodeData } = useReactFlow();
  const quoteWaitSec = useQuoteGate("changenow");
  const [presetId, setPresetId] = useState<ChangeNowPresetId>("btc-pls");
  const preset =
    CHANGENOW_PRESETS.find((p) => p.id === presetId) ?? CHANGENOW_PRESETS[0];
  const [amountHuman, setAmountHuman] = useState<string>(preset.defaultAmount);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quote, setQuote] = useState<ChangeNowQuoteOk | null>(null);
  const cachedLimits = getCachedChangeNowLimits(presetId);
  const limitsForWarn =
    quote && quote.minAmount && quote.maxAmount
      ? { min: quote.minAmount, max: quote.maxAmount }
      : cachedLimits?.minAmount && cachedLimits?.maxAmount
        ? { min: cachedLimits.minAmount, max: cachedLimits.maxAmount }
        : null;
  const outOfBand = limitsForWarn
    ? amountOutOfBand(amountHuman, limitsForWarn.min, limitsForWarn.max)
    : null;

  const onPreset = useCallback((id: ChangeNowPresetId) => {
    setPresetId(id);
    const p = CHANGENOW_PRESETS.find((x) => x.id === id) ?? CHANGENOW_PRESETS[0];
    setAmountHuman(p.defaultAmount);
    setQuote(null);
    setError(null);
  }, []);

  const run = useCallback(async () => {
    setError(null);
    setQuote(null);
    const p = CHANGENOW_PRESETS.find((x) => x.id === presetId) ?? CHANGENOW_PRESETS[0];
    setBusy(true);
    const q = await quoteChangeNow({
      fromCurrency: p.fromCurrency,
      fromNetwork: p.fromNetwork,
      toCurrency: p.toCurrency,
      toNetwork: p.toNetwork,
      fromAmount: amountHuman,
      presetId: p.id,
    });
    setBusy(false);
    if (!q.ok) {
      setError(q.error);
      return;
    }
    setQuote(q);

    const fees = parseOnrampFees(data.feeHop);
    updateNodeData(nodeId, {
      lastQuote: {
        destAmount: q.toAmount,
        providerType: q.provider,
        percentFee: null,
        at: Date.now(),
        amountIn: q.fromAmount,
        destAmountWei: q.toAmount,
        venueId: data.venueId,
      },
      feeHop: buildOnrampFeeHop(
        data.venueLabel,
        {
          spreadBps: fees.spreadBps,
          fixedUsd: fees.fixedUsd,
          withdrawalUsd: fees.withdrawalUsd,
        },
        data.feeHop.id,
        data.feeHop.role ?? "onramp",
      ),
    });
  }, [
    amountHuman,
    data.feeHop,
    data.venueId,
    data.venueLabel,
    nodeId,
    presetId,
    updateNodeData,
  ]);

  return (
    <div className="changenow-quote nodrag nowheel">
      <div className="swap-row">
        <label>
          Route
          <select
            value={presetId}
            disabled={busy}
            onChange={(e) => onPreset(e.target.value as ChangeNowPresetId)}
          >
            {CHANGENOW_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Amount
          <input
            type="text"
            inputMode="decimal"
            disabled={busy}
            value={amountHuman}
            onChange={(e) => {
              setAmountHuman(e.target.value);
              setQuote(null);
              setError(null);
            }}
          />
        </label>
        <button
          type="button"
          disabled={busy || quoteWaitSec > 0 || outOfBand != null || !(Number(amountHuman) > 0 && Number.isFinite(Number(amountHuman)))}
          onClick={() => void run()}
          title={
            outOfBand
              ? `amount ${outOfBand}`
              : quoteWaitSec > 0
                ? `gateQuote cool-down · ${quoteWaitSec}s`
                : undefined
          }
        >
          {busy ? "…" : quoteWaitSec > 0 ? `wait ${quoteWaitSec}s` : "Quote"}
        </button>
      </div>
      {error ? <div className="status status-down">{error}</div> : null}
      {outOfBand ? (
        <div className="hint warn" title="Compare amount to cached or last quote limits">
          amount {outOfBand} · adjust before Quote
        </div>
      ) : null}
      {!quote && cachedLimits?.minAmount && cachedLimits.maxAmount ? (
        <div
          className="hint"
          title={`ChangeNOW limits age · cached ${formatLimitsAge(cachedLimits.at)} · TTL from last quote on preset`}
        >
          cached limits {cachedLimits.minAmount}–{cachedLimits.maxAmount}{" "}
          {cachedLimits.limitsUnit} · {formatLimitsAge(cachedLimits.at)}
        </div>
      ) : null}
      {quote ? (
        <div
          className="quote-out"
          title={
            quote.minAmount && quote.maxAmount
              ? `ChangeNOW limits age · fresh from this Quote · ${quote.minAmount}–${quote.maxAmount} ${quote.limitsUnit}`
              : undefined
          }
        >
          → {quote.toAmount} {quote.toSymbol}
          {quote.minAmount && quote.maxAmount
            ? ` · limits ${quote.minAmount}–${quote.maxAmount} ${quote.limitsUnit}`
            : ""}
          {quote.speedForecastMinutes
            ? ` · ~${quote.speedForecastMinutes}m`
            : ""}
          {quote.highNetworkFee ? " · high network fee" : ""}
        </div>
      ) : null}
      {quote?.warning ? (
        <div className="status status-down">{quote.warning}</div>
      ) : null}
      <div className="hint">
        vip-api.changenow.io · fee in rate · quote only · no broadcast
      </div>
    </div>
  );
}
