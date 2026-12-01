import { useCallback, useEffect, useMemo, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import type { Address, Hex } from "viem";
import { useDesk } from "../desk/DeskContext";
import {
  parseAmount,
  prepareExactInSwap,
  prepareExactOutSwap,
  quoteExactIn,
  quoteExactOut,
  tradeableCoins,
} from "../chain/pulsex";
import {
  estimateGasViaRpc,
  summarizePulsexSwapFees,
} from "../fees/pulsexHop";
import type { CoinDef } from "../modules/coins";
import { PulseXTradeQuoteFace } from "./PulseXTradeQuoteFace";
import { TradeSwapInputs, type PulsexSwapMode } from "./TradeSwapInputs";
import { registerDeskQuote } from "../desk/deskQuoteBus";
import { tradeModuleId } from "../modules/trade";
import {
  useDeskTradeLastQuote,
  useQuoteGate,
  useSyncTradeLastQuote,
} from "./useQuoteGate";
import { usePulseXTradeSign } from "./usePulseXTradeSign";
import { raceMs } from "../lib/raceMs";

type Phase = "idle" | "quoting" | "preview" | "signing" | "done";

/** Quote button must not sit on Quoting forever (RPC budget / hung eth_call). */
const PULSEX_QUOTE_MS = 15_000;
/** Gas estimate is optional — never hold the quote face for this. */
const PULSEX_GAS_EST_MS = 6_000;

function isTradeableCoin(coins: CoinDef[], id: string): boolean {
  return coins.some((c) => c.id === id);
}

function pickTokenOutIfClash(
  coins: CoinDef[],
  tokenInId: string,
  preferredOut = "hex",
): string {
  if (preferredOut !== tokenInId) return preferredOut;
  return coins.find((c) => c.id !== tokenInId)?.id ?? preferredOut;
}

type PulseXPanelProps = { nodeId: string };

export function PulseXTradePanel({ nodeId }: PulseXPanelProps) {
  const { updateNodeData } = useReactFlow();
  const {
    rpcUrl,
    address,
    addressSource,
    derivationPath,
    chainId,
    coinId,
    tradeIntent,
  } = useDesk();
  const coins = useMemo(() => tradeableCoins(), []);
  const [tokenInId, setTokenInId] = useState(() =>
    isTradeableCoin(coins, coinId) ? coinId : "pls",
  );
  const [tokenOutId, setTokenOutId] = useState(() => {
    const inId = isTradeableCoin(coins, coinId) ? coinId : "pls";
    return pickTokenOutIfClash(coins, inId, "hex");
  });
  const [amountHuman, setAmountHuman] = useState("1000");
  const [slippageBps, setSlippageBps] = useState(100); // 1%
  const [swapMode, setSwapMode] = useState<PulsexSwapMode>("exactIn");
  const [feeOnTransfer, setFeeOnTransfer] = useState(false);
  const [quoteOut, setQuoteOut] = useState<bigint | null>(null);
  const [quoteIn, setQuoteIn] = useState<bigint | null>(null);
  const [gasEstimateWei, setGasEstimateWei] = useState<bigint | null>(null);
  const [gasEstimateAt, setGasEstimateAt] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const quoteWaitSec = useQuoteGate("pulsex");
  const { age: lastQuoteAge } = useDeskTradeLastQuote(nodeId, "pulsex");

  const clearGas = useCallback(() => {
    setGasEstimateWei(null);
    setGasEstimateAt(null);
  }, []);

  const clearLocalQuote = useCallback(() => {
    setQuoteOut(null);
    setQuoteIn(null);
    clearGas();
  }, [clearGas]);
  useSyncTradeLastQuote(nodeId, "pulsex", clearLocalQuote);

  useEffect(() => {
    if (
      tradeIntent &&
      isTradeableCoin(coins, tradeIntent.inId) &&
      isTradeableCoin(coins, tradeIntent.outId)
    ) {
      setTokenInId(tradeIntent.inId);
      setTokenOutId(tradeIntent.outId);
      setQuoteOut(null);
      setQuoteIn(null);
      clearGas();
      return;
    }
    if (!isTradeableCoin(coins, coinId)) return;
    setTokenInId(coinId);
    setQuoteOut(null);
    setQuoteIn(null);
    clearGas();
    setTokenOutId((out) =>
      out === coinId ? pickTokenOutIfClash(coins, coinId, out) : out,
    );
  }, [clearGas, coinId, coins, tradeIntent]);

  const tokenIn = coins.find((c) => c.id === tokenInId) ?? coins[0];
  const tokenOut =
    coins.find((c) => c.id === tokenOutId) ??
    coins.find((c) => c.id !== tokenIn.id) ??
    coins[1];

  const flip = useCallback(() => {
    setTokenInId(tokenOut.id);
    setTokenOutId(tokenIn.id);
    setQuoteOut(null);
    setQuoteIn(null);
    clearGas();
  }, [clearGas, tokenIn.id, tokenOut.id]);

  const fetchSwapGasEstimate = useCallback(
    async (
      amountIn: bigint,
      amountOut: bigint,
      from: Address,
      mode: PulsexSwapMode,
    ): Promise<bigint | null> => {
      try {
        const prepared =
          mode === "exactOut"
            ? prepareExactOutSwap({
                tokenIn,
                tokenOut,
                amountOut,
                amountIn,
                recipient: from,
                slippageBps,
              })
            : prepareExactInSwap({
                tokenIn,
                tokenOut,
                amountIn,
                amountOut,
                recipient: from,
                slippageBps,
              });
        return await estimateGasViaRpc(rpcUrl, from, {
          to: prepared.to,
          data: prepared.data as Hex,
          value: prepared.value,
        });
      } catch {
        return null;
      }
    },
    [rpcUrl, slippageBps, tokenIn, tokenOut],
  );

  const runQuote = useCallback(async () => {
    setError(null);
    setTxHash(null);
    setQuoteOut(null);
    setQuoteIn(null);
    clearGas();
    setPhase("quoting");
    try {
      const quoteJob = (async () => {
        if (swapMode === "exactIn") {
          const amountIn = parseAmount(amountHuman, tokenIn.decimals);
          if (amountIn === null) return { err: "bad amount" as const };
          const q = await quoteExactIn(rpcUrl, tokenIn, tokenOut, amountIn);
          if (!q.ok) return { err: q.error };
          return {
            mode: "exactIn" as const,
            amountIn,
            amountOut: q.amountOut,
          };
        }
        const amountOut = parseAmount(amountHuman, tokenOut.decimals);
        if (amountOut === null) return { err: "bad amount" as const };
        const q = await quoteExactOut(rpcUrl, tokenIn, tokenOut, amountOut);
        if (!q.ok) return { err: q.error };
        return {
          mode: "exactOut" as const,
          amountIn: q.amountIn,
          amountOut,
        };
      })();

      const got = await raceMs(
        quoteJob,
        PULSEX_QUOTE_MS,
        "PulseX quote timed out — RPC busy or hung; retry",
      );
      if ("err" in got) {
        setError(got.err || "quote failed");
        return;
      }

      if (got.mode === "exactIn") {
        setQuoteOut(got.amountOut);
      } else {
        setQuoteIn(got.amountIn);
      }
      updateNodeData(nodeId, {
        lastQuote: {
          amountInWei: got.amountIn.toString(),
          amountOutWei: got.amountOut.toString(),
          at: Date.now(),
          venueId: "pulsex",
        },
      });

      /* Gas sketch after quote face is live — never block Quoting. */
      if (address) {
        void raceMs(
          fetchSwapGasEstimate(
            got.amountIn,
            got.amountOut,
            address as Address,
            got.mode,
          ),
          PULSEX_GAS_EST_MS,
          "gas estimate timed out",
        )
          .then((gas) => {
            setGasEstimateWei(gas);
            setGasEstimateAt(gas != null ? Date.now() : null);
          })
          .catch(() => {
            /* optional */
          });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "quote failed");
    } finally {
      setPhase("idle");
    }
  }, [
    address,
    amountHuman,
    clearGas,
    fetchSwapGasEstimate,
    nodeId,
    rpcUrl,
    swapMode,
    tokenIn,
    tokenOut,
    updateNodeData,
  ]);

  useEffect(() => registerDeskQuote(tradeModuleId("pulsex"), runQuote), [runQuote]);

  const sign = usePulseXTradeSign({
    rpcUrl,
    address,
    addressSource,
    derivationPath,
    chainId,
    tokenIn,
    tokenOut,
    amountHuman,
    slippageBps,
    swapMode,
    feeOnTransfer,
    setPhase,
    setError,
    setTxHash,
    setQuoteOut,
    setQuoteIn,
    setGasEstimateWei,
    setGasEstimateAt,
    fetchSwapGasEstimate,
  });

  const feeLegs = useMemo(() => {
    if (swapMode === "exactIn") {
      if (quoteOut === null) return null;
      const amountIn = parseAmount(amountHuman, tokenIn.decimals);
      if (amountIn === null) return null;
      return summarizePulsexSwapFees(amountIn, quoteOut, gasEstimateWei);
    }
    if (quoteIn === null) return null;
    const amountOut = parseAmount(amountHuman, tokenOut.decimals);
    if (amountOut === null) return null;
    return summarizePulsexSwapFees(quoteIn, amountOut, gasEstimateWei);
  }, [
    amountHuman,
    gasEstimateWei,
    quoteIn,
    quoteOut,
    swapMode,
    tokenIn.decimals,
    tokenOut.decimals,
  ]);

  return (
    <div className="pulsex-trade nodrag">
      <TradeSwapInputs
        coins={coins}
        tokenIn={tokenIn}
        tokenOut={tokenOut}
        swapMode={swapMode}
        amountHuman={amountHuman}
        slippageBps={slippageBps}
        onSwapModeChange={(mode) => {
          setSwapMode(mode);
          if (mode === "exactOut") setFeeOnTransfer(false);
          setQuoteOut(null);
          setQuoteIn(null);
          clearGas();
          sign.clearPreview();
        }}
        feeOnTransfer={feeOnTransfer}
        onFeeOnTransferChange={(v) => {
          setFeeOnTransfer(v);
          setQuoteOut(null);
          clearGas();
          sign.clearPreview();
        }}
        onFlip={() => {
          flip();
          sign.clearPreview();
        }}
        onTokenInChange={(id) => {
          setTokenInId(id);
          setQuoteOut(null);
          setQuoteIn(null);
          clearGas();
          sign.clearPreview();
        }}
        onTokenOutChange={(id) => {
          setTokenOutId(id);
          setQuoteOut(null);
          setQuoteIn(null);
          clearGas();
          sign.clearPreview();
        }}
        onAmountChange={(v) => {
          setAmountHuman(v);
          setQuoteOut(null);
          setQuoteIn(null);
          clearGas();
          sign.clearPreview();
        }}
        onSlippageChange={(bps) => {
          setSlippageBps(bps);
          sign.clearPreview();
        }}
      />

      <PulseXTradeQuoteFace
        tokenIn={tokenIn}
        tokenOut={tokenOut}
        swapMode={swapMode}
        quoteOut={quoteOut}
        quoteIn={quoteIn}
        feeLegs={feeLegs}
        gasEstimateAt={gasEstimateAt}
        quoteWaitSec={quoteWaitSec}
        lastQuoteAge={lastQuoteAge}
        slippageBps={slippageBps}
        quoteFresh={
          swapMode === "exactIn" ? quoteOut !== null : quoteIn !== null
        }
        address={address}
        addressSource={addressSource}
        canBroadcast={sign.canBroadcast}
        phase={phase}
        signPreview={sign.signPreview}
        error={error}
        txHash={txHash}
        onQuote={runQuote}
        onConfirmSign={sign.runConfirmSign}
        onClearPreview={sign.clearPreview}
        onSwap={sign.runSwap}
      />
    </div>
  );
}