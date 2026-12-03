import { useCallback, useState } from "react";
import {
  HYPERLANE_QUOTE_FALLBACK_RECIPIENT,
  quoteHyperlaneIgpViaDesk,
  type HyperlaneIgpQuoteOk,
} from "../chain/hyperlane";
import { cacheAgeMs, isPoliteDebug, POLITE } from "../lib/polite";
import { useQuoteGate } from "./useQuoteGate";

export function HyperlaneIgpPanel() {
  const [amountUsdc, setAmountUsdc] = useState("100");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quote, setQuote] = useState<HyperlaneIgpQuoteOk | null>(null);
  const quoteWaitSec = useQuoteGate("hyperlane");

  const run = useCallback(async () => {
    setError(null);
    setQuote(null);
    setBusy(true);
    const q = await quoteHyperlaneIgpViaDesk({ amountUsdc });
    setBusy(false);
    if (!q.ok) {
      setError(q.error);
      return;
    }
    setQuote(q);
  }, [amountUsdc]);

  return (
    <div className="hyperlane-igp rubic-quote nodrag nowheel">
      <div className="swap-row">
        <label>
          hUSDC to receive on Pulse
          <input
            type="text"
            inputMode="decimal"
            disabled={busy}
            value={amountUsdc}
            onChange={(e) => {
              setAmountUsdc(e.target.value);
              setQuote(null);
              setError(null);
            }}
          />
        </label>
        <button
          type="button"
          disabled={busy || quoteWaitSec > 0}
          onClick={() => void run()}
          title={
            quoteWaitSec > 0
              ? `gateQuote cool-down · ${quoteWaitSec}s`
              : undefined
          }
        >
          {busy
            ? "…"
            : quoteWaitSec > 0
              ? `wait ${quoteWaitSec}s`
              : "Estimate delivery gas"}
        </button>
      </div>
      {error ? <div className="status status-down">{error}</div> : null}
      {quote ? (
        <div className="quote-out">
          IGP ~{quote.nativeFeeEth} ETH ({quote.nativeFeeWei} wei) · approve{" "}
          {quote.totalUsdcHuman} USDC total · recipient plan{" "}
          {quote.recipient.slice(0, 8)}…
          {isPoliteDebug()
            ? (() => {
                const key = `hyperlane-igp:${amountUsdc.trim()}:${HYPERLANE_QUOTE_FALLBACK_RECIPIENT.toLowerCase()}`;
                const age = cacheAgeMs(key, POLITE.quoteMinMs);
                return age != null
                  ? ` · coalesce cache ${Math.round(age / 1000)}s`
                  : " · coalesce miss";
              })()
            : null}
        </div>
      ) : null}
      <div className="hint">
        eth warp quoteTransferRemote → domain {369} · fallback{" "}
        {HYPERLANE_QUOTE_FALLBACK_RECIPIENT.slice(0, 10)}… · no broadcast ·
        delivery = explorer (not in-module transfer)
      </div>
    </div>
  );
}
