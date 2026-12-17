import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { useDesk } from "../desk/DeskContext";
import {
  formatUnits,
  parseAmount,
  pathToken,
  quoteNineMm,
  quoteNineMmV2ExactOut,
  tradeableCoins,
  type NineMmQuoteOk,
  type NineMmV2ExactOutOk,
} from "../chain/nineMm";
import { fetchNineMmPriceUsd } from "../lib/nineMmPrices";
import { registerDeskQuote } from "../desk/deskQuoteBus";
import { raceMs } from "../lib/raceMs";
import { tradeModuleId, type TradeLastQuote } from "../modules/trade";
import { NineMmDeskExtras } from "./NineMmDeskExtras";
import { NineMmSwapFace } from "./NineMmSwapFace";
import { NineMmCoinSelect } from "./NineMmCoinSelect";
import {
  useNineMmSwapSign,
  type NineMmSwapMode,
} from "./useNineMmSwapSign";
import {
  useDeskTradeLastQuote,
  useQuoteGate,
  useSyncTradeLastQuote,
} from "./useQuoteGate";

type Phase = "idle" | "quoting" | "preview" | "signing" | "done";

const NINE_MM_QUOTE_MS = 20_000;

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
  const [swapMode, setSwapMode] = useState<NineMmSwapMode>("exactIn");
  const [tokenInId, setTokenInId] = useState("pls");
  const [tokenOutId, setTokenOutId] = useState("hex");
  const [amountHuman, setAmountHuman] = useState("1000");
  const [slippageBps, setSlippageBps] = useState(100);
  const [quoteOut, setQuoteOut] = useState<bigint | null>(null);
  const [quoteIn, setQuoteIn] = useState<bigint | null>(null);
  const [lastQuoteLocal, setLastQuoteLocal] = useState<NineMmQuoteOk | null>(
    null,
  );
  const [lastExactOutLocal, setLastExactOutLocal] =
    useState<NineMmV2ExactOutOk | null>(null);
  const [priceHint, setPriceHint] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const quoteWaitSec = useQuoteGate("9mm");

  const mountedRef = useRef(true);
  const quoteReqIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const tokenIn = coins.find((c) => c.id === tokenInId) ?? coins[0];
  const tokenOut =
    coins.find((c) => c.id === tokenOutId) ??
    coins.find((c) => c.id !== tokenIn.id) ??
    coins[1];

  const clearQuote = useCallback(() => {
    quoteReqIdRef.current += 1;
    setQuoteOut(null);
    setQuoteIn(null);
    setLastQuoteLocal(null);
    setLastExactOutLocal(null);
  }, []);
  useSyncTradeLastQuote(nodeId, "9mm", clearQuote);

  const stampExactInQuote = useCallback(
    (amountIn: bigint, q: NineMmQuoteOk) => {
      setQuoteOut(q.amountOut);
      setQuoteIn(null);
      setLastQuoteLocal(q);
      setLastExactOutLocal(null);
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

  const stampExactOutQuote = useCallback(
    (amountOut: bigint, q: NineMmV2ExactOutOk) => {
      setQuoteIn(q.amountIn);
      setQuoteOut(null);
      setLastExactOutLocal(q);
      setLastQuoteLocal(null);
      updateNodeData(nodeId, {
        lastQuote: {
          amountInWei: q.amountIn.toString(),
          amountOutWei: amountOut.toString(),
          at: Date.now(),
          venueId: "9mm",
        },
      });
    },
    [nodeId, updateNodeData],
  );

  const {
    signPreview,
    canBroadcast,
    clearPreview,
    runBuildPreview,
    runConfirmSign,
  } = useNineMmSwapSign({
    rpcUrl,
    address,
    addressSource,
    derivationPath,
    chainId,
    swapMode,
    amountHuman,
    tokenIn,
    tokenOut,
    slippageBps,
    invalidateQuote: clearQuote,
    stampExactInQuote,
    stampExactOutQuote,
    setError,
    setPhase,
    setTxHash,
  });

  useEffect(() => {
    clearQuote();
    clearPreview();
    setError(null);
    setTxHash(null);
  }, [
    swapMode,
    tokenIn.id,
    tokenOut.id,
    amountHuman,
    slippageBps,
    address,
    chainId,
    rpcUrl,
    clearQuote,
    clearPreview,
  ]);

  useEffect(() => {
    if (!tradeIntent) return;
    if (tradeIntent.inId === tradeIntent.outId) return;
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
  }, [tokenIn.id, tokenOut.id]);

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

  const runQuote = useCallback(async () => {
    setError(null);
    setTxHash(null);
    clearQuote();
    clearPreview();
    if (!rpcUrl) {
      setError("desk network endpoint missing");
      return;
    }

    const reqId = ++quoteReqIdRef.current;
    const isCurrent = () => mountedRef.current && quoteReqIdRef.current === reqId;
    const amountCoin = swapMode === "exactOut" ? tokenOut : tokenIn;
    const parsedAmount = parseAmount(amountHuman, amountCoin.decimals);
    if (parsedAmount === null || parsedAmount <= 0n) {
      setError("bad amount");
      return;
    }

    setPhase("quoting");
    try {
      if (swapMode === "exactOut") {
        const q = await raceMs(
          quoteNineMmV2ExactOut(rpcUrl, tokenIn, tokenOut, parsedAmount),
          NINE_MM_QUOTE_MS,
          "9mm V2 exact-out quote timed out — RPC busy; retry",
        );
        if (!isCurrent()) return;
        if (!q.ok) {
          setError(q.error);
          return;
        }
        stampExactOutQuote(parsedAmount, q);
      } else {
        const q = await raceMs(
          quoteNineMm(rpcUrl, tokenIn, tokenOut, parsedAmount),
          NINE_MM_QUOTE_MS,
          "9mm quote timed out — RPC busy; retry",
        );
        if (!isCurrent()) return;
        if (!q.ok) {
          setError(q.error);
          return;
        }
        stampExactInQuote(parsedAmount, q);
      }
    } catch (e) {
      if (!isCurrent()) return;
      setError(e instanceof Error ? e.message : "quote failed");
    } finally {
      if (isCurrent()) {
        setPhase((p) => (p === "quoting" ? "idle" : p));
      }
    }
  }, [
    amountHuman, clearPreview, clearQuote, rpcUrl,
    stampExactInQuote, stampExactOutQuote, swapMode, tokenIn, tokenOut,
  ]);

  useEffect(
    () => registerDeskQuote(tradeModuleId("9mm"), () => void runQuote()),
    [runQuote],
  );

  const quoted =
    swapMode === "exactOut"
      ? quoteIn !== null && lastExactOutLocal !== null
      : quoteOut !== null && lastQuoteLocal !== null;
  const quoteRoute =
    swapMode === "exactOut"
      ? (lastExactOutLocal?.route ?? null)
      : (lastQuoteLocal?.route ?? null);
  const quoteHint =
    swapMode === "exactOut"
      ? (lastExactOutLocal?.hint ?? null)
      : (lastQuoteLocal?.hint ?? null);
  const amountCoin = swapMode === "exactOut" ? tokenOut : tokenIn;

  return (
    <div className="pulsex-trade nodrag">
      <div className="hint law">
        {swapMode === "exactOut"
          ? quoted
            ? "quoted · on-chain · 9mm V2 exact-out (V3 stays exact-in)"
            : "9mm V2 exact-out · set amount to receive (V3 stays exact-in)"
          : quoted
            ? `quoted · on-chain · clear-sign follows best (${lastQuoteLocal?.route ?? "v2/v3"})`
            : "quote V2+V3 · clear-sign uses best on-chain route"}
      </div>
      {swapMode === "exactIn" && lastQuoteLocal?.versionOutputs && (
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

      <label className="swap-mode-label">
        Swap mode
        <select
          value={swapMode}
          onChange={(e) => setSwapMode(e.target.value as NineMmSwapMode)}
        >
          <option value="exactIn">Exact in · V2 + V3 (amount you sell)</option>
          <option value="exactOut">Exact out · V2 only (amount you receive)</option>
        </select>
      </label>

      <div className="swap-row">
        <label>
          From
          <NineMmCoinSelect
            coins={coins}
            value={tokenIn.id}
            excludeId={tokenOut.id}
            onChange={setTokenInId}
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
            onChange={setTokenOutId}
          />
        </label>
      </div>

      <label className="amount-label">
        {swapMode === "exactOut"
          ? `Amount to receive (${amountCoin.symbol})`
          : `Amount (${amountCoin.symbol})`}
        <input
          value={amountHuman}
          onChange={(e) => setAmountHuman(e.target.value)}
          inputMode="decimal"
          placeholder="0.0"
        />
      </label>

      <label className="amount-label">
        Slippage (bps · {(slippageBps / 100).toFixed(2)}%)
        <input
          value={String(slippageBps)}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isFinite(n)) {
              setSlippageBps(Math.max(0, Math.min(5000, Math.floor(n))));
            }
          }}
          inputMode="numeric"
        />
      </label>

      {swapMode === "exactOut" ? (
        <div className="hint law">
          Exact out uses 9mm V2 Router · slippage raises max {tokenIn.symbol} spent
          (V3 remains exact-in)
        </div>
      ) : null}

      {priceHint ? <div className="hint">{priceHint}</div> : null}

      {quoteOut === null && quoteIn === null && lastQuote ? (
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
        swapMode={swapMode}
        quoteOut={quoteOut}
        quoteIn={quoteIn}
        quoteRoute={quoteRoute}
        quoteHint={quoteHint}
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
