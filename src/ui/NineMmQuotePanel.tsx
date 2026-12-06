import { useCallback, useEffect, useMemo, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { useDesk } from "../desk/DeskContext";
import {
  formatUnits,
  parseAmount,
  pathToken,
  quoteNineMm,
  tradeableCoins,
  type NineMmQuoteOk,
  type PreparedSwap,
} from "../chain/nineMm";
import { fetchNineMmPriceUsd } from "../lib/nineMmPrices";
import { registerDeskQuote } from "../desk/deskQuoteBus";
import { raceMs } from "../lib/raceMs";
import { tradeModuleId, type TradeLastQuote } from "../modules/trade";
import type { ClearSignTxLine } from "./ClearSignTxSummary";
import { NineMmDeskExtras } from "./NineMmDeskExtras";
import { NineMmSwapFace } from "./NineMmSwapFace";
import { NineMmCoinSelect } from "./NineMmCoinSelect";
import { useNineMmSwapSign } from "./useNineMmSwapSign";
import {
  useDeskTradeLastQuote,
  useQuoteGate,
  useSyncTradeLastQuote,
} from "./useQuoteGate";

type Phase = "idle" | "quoting" | "preview" | "signing" | "done";

type NineMmPanelProps = {
  nodeId: string;
  lastQuote?: TradeLastQuote | null;
};

export function NineMmQuotePanel({ nodeId, lastQuote }: NineMmPanelProps) {
  const { updateNodeData } = useReactFlow();
  const {
    rpcUrl,
    address,
    addressSource,
    derivationPath,
    chainId,
    tradeIntent,
  } = useDesk();
  const { age: lastQuoteAge } = useDeskTradeLastQuote(nodeId, "9mm");
  const coins = useMemo(() => tradeableCoins(), []);
  const [tokenInId, setTokenInId] = useState("pls");
  const [tokenOutId, setTokenOutId] = useState("hex");
  const [amountHuman, setAmountHuman] = useState("1000");
  const [slippageBps, setSlippageBps] = useState(100);
  const [quoteOut, setQuoteOut] = useState<bigint | null>(null);
  const [lastQuoteLocal, setLastQuoteLocal] = useState<NineMmQuoteOk | null>(
    null,
  );
  const [priceHint, setPriceHint] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [signPreview, setSignPreview] = useState<ClearSignTxLine[] | null>(
    null,
  );
  const [pendingSwap, setPendingSwap] = useState<PreparedSwap | null>(null);
  const [pendingAmountIn, setPendingAmountIn] = useState<bigint | null>(null);
  const quoteWaitSec = useQuoteGate("9mm");

  const tokenIn = coins.find((c) => c.id === tokenInId) ?? coins[0];
  const tokenOut =
    coins.find((c) => c.id === tokenOutId) ??
    coins.find((c) => c.id !== tokenIn.id) ??
    coins[1];

  const clearQuote = useCallback(() => {
    setQuoteOut(null);
    setLastQuoteLocal(null);
  }, []);
  useSyncTradeLastQuote(nodeId, "9mm", clearQuote);

  const clearPreview = useCallback(() => {
    setSignPreview(null);
    setPendingSwap(null);
    setPendingAmountIn(null);
    if (phase === "preview" || phase === "signing") setPhase("idle");
  }, [phase]);

  useEffect(() => {
    if (!tradeIntent) return;
    const inOk = coins.some((c) => c.id === tradeIntent.inId);
    const outOk = coins.some((c) => c.id === tradeIntent.outId);
    if (!inOk || !outOk) return;
    setTokenInId(tradeIntent.inId);
    setTokenOutId(tradeIntent.outId);
    clearQuote();
    clearPreview();
  }, [tradeIntent, coins, clearQuote, clearPreview]);

  const flip = useCallback(() => {
    setTokenInId(tokenOut.id);
    setTokenOutId(tokenIn.id);
    clearQuote();
    clearPreview();
  }, [tokenIn.id, tokenOut.id, clearQuote, clearPreview]);

  useEffect(() => {
    if (!tokenOut) {
      setPriceHint(null);
      return;
    }
    let cancelled = false;
    const addr = pathToken(tokenOut).toLowerCase();
    void fetchNineMmPriceUsd(addr).then((usd) => {
      if (cancelled) return;
      setPriceHint(
        usd != null ? `data.9mm ~$${usd.toFixed(4)} ${tokenOut.symbol}` : null,
      );
    });
    return () => {
      cancelled = true;
    };
  }, [tokenOut]);

  const stampQuote = useCallback(
    (amountIn: bigint, q: NineMmQuoteOk) => {
      setQuoteOut(q.amountOut);
      setLastQuoteLocal(q);
      updateNodeData(nodeId, {
        lastQuote: {
          amountInWei: amountIn.toString(),
          amountOutWei: q.amountOut.toString(),
          at: Date.now(),
          venueId: "9mm",
        },
      });
    },
    [nodeId, updateNodeData],
  );

  const runQuote = useCallback(async () => {
    setError(null);
    clearQuote();
    clearPreview();
    if (!rpcUrl) {
      setError("desk network endpoint missing");
      return;
    }
    const amountIn = parseAmount(amountHuman, tokenIn.decimals);
    if (amountIn === null) {
      setError("bad amount");
      return;
    }
    setPhase("quoting");
    try {
      const q = await raceMs(
        quoteNineMm(rpcUrl, tokenIn, tokenOut, amountIn),
        20_000,
        "9mm quote timed out — RPC busy; retry",
      );
      if (!q.ok) {
        setError(q.error);
        return;
      }
      stampQuote(amountIn, q);
    } catch (e) {
      setError(e instanceof Error ? e.message : "quote failed");
    } finally {
      setPhase("idle");
    }
  }, [
    amountHuman,
    clearPreview,
    clearQuote,
    rpcUrl,
    stampQuote,
    tokenIn,
    tokenOut,
  ]);

  useEffect(
    () => registerDeskQuote(tradeModuleId("9mm"), () => void runQuote()),
    [runQuote],
  );

  const { canBroadcast, runBuildPreview, runConfirmSign } = useNineMmSwapSign({
    signPreview,
    rpcUrl,
    address,
    addressSource,
    derivationPath,
    chainId,
    amountHuman,
    tokenIn,
    tokenOut,
    slippageBps,
    stampQuote,
    clearPreview,
    pendingSwap,
    pendingAmountIn,
    setError,
    setPhase,
    setSignPreview,
    setPendingSwap,
    setPendingAmountIn,
    setTxHash,
  });

  const quoted = quoteOut !== null && lastQuoteLocal !== null;

  return (
    <div className="pulsex-trade nodrag">
      <div className="hint law">
        {quoted
          ? `quoted · on-chain · clear-sign follows best (${lastQuoteLocal?.route ?? "v2/v3"})`
          : "quote V2+V3 · clear-sign uses best on-chain route"}
      </div>
      {lastQuoteLocal?.versionOutputs && (
        <ul aria-label="9mm quotes by router version">
          {(["v2", "v3"] as const).map((version) => {
            const output = lastQuoteLocal.versionOutputs![version];
            return (
              <li key={version}>
                {version.toUpperCase()} · {output === null
                  ? "Quote unavailable"
                  : `${formatUnits(output, tokenOut.decimals)} ${tokenOut.symbol}`}
              </li>
            );
          })}
        </ul>
      )}

      <div className="swap-row">
        <label>
          From
          <NineMmCoinSelect
            coins={coins}
            value={tokenIn.id}
            excludeId={tokenOut.id}
            onChange={(id) => {
              setTokenInId(id);
              clearQuote();
              clearPreview();
            }}
          />
        </label>
        <button type="button" className="flip" onClick={flip} title="Flip">
          ↔
        </button>
        <label>
          To
          <NineMmCoinSelect
            coins={coins}
            value={tokenOut.id}
            excludeId={tokenIn.id}
            onChange={(id) => {
              setTokenOutId(id);
              clearQuote();
              clearPreview();
            }}
          />
        </label>
      </div>

      <label className="amount-label">
        Amount ({tokenIn.symbol})
        <input
          value={amountHuman}
          onChange={(e) => {
            setAmountHuman(e.target.value);
            clearQuote();
            clearPreview();
          }}
          inputMode="decimal"
          placeholder="0.0"
        />
      </label>

      <label className="amount-label">
        Slippage (bps)
        <input
          value={String(slippageBps)}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isFinite(n)) setSlippageBps(Math.max(0, Math.min(5000, n)));
            clearPreview();
          }}
          inputMode="numeric"
        />
      </label>

      {priceHint ? <div className="hint">{priceHint}</div> : null}

      {!quoteOut && lastQuote ? (
        <div className="quote-out quote-stale" title="Saved for Fee Map pull">
          last · in {lastQuote.amountInWei} wei → out {lastQuote.amountOutWei}{" "}
          wei
        </div>
      ) : null}

      {rpcUrl ? (
        <div className="hint addr-live">
          desk rpc {rpcUrl.replace(/^https?:\/\//, "").slice(0, 28)}…
        </div>
      ) : (
        <div className="hint warn">Set desk RPC on Network module</div>
      )}

      <NineMmSwapFace
        tokenIn={tokenIn}
        tokenOut={tokenOut}
        quoteOut={quoteOut}
        quoteRoute={lastQuoteLocal?.route ?? null}
        quoteHint={lastQuoteLocal?.hint ?? null}
        lastQuoteAge={lastQuoteAge}
        quoteWaitSec={quoteWaitSec}
        address={address}
        addressSource={addressSource}
        canBroadcast={canBroadcast}
        phase={phase}
        signPreview={signPreview}
        error={error}
        txHash={txHash}
        onQuote={() => void runQuote()}
        onConfirmSign={() => void runConfirmSign()}
        onClearPreview={clearPreview}
        onSwap={() => void runBuildPreview()}
      />

      <NineMmDeskExtras />
    </div>
  );
}
