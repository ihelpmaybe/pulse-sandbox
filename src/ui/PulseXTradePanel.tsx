import { useCallback, useEffect, useMemo, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { useDesk } from "../desk/DeskContext";
import { parseAmount, tradeableCoins } from "../chain/pulsex";
import { summarizePulsexSwapFees } from "../fees/pulsexHop";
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
import { usePulseXTradeQuote } from "./usePulseXTradeQuote";

type Phase = "idle" | "quoting" | "preview" | "signing" | "done";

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

  const { runQuote, fetchSwapGasEstimate } = usePulseXTradeQuote({
    rpcUrl,
    address,
    nodeId,
    tokenIn,
    tokenOut,
    amountHuman,
    slippageBps,
    swapMode,
    feeOnTransfer,
    clearGas,
    setPhase,
    setError,
    setTxHash,
    setQuoteOut,
    setQuoteIn,
    setGasEstimateWei,
    setGasEstimateAt,
    updateNodeData,
  });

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

  const { clearPreview: clearSignPreview } = sign;

  useEffect(() => {
    clearSignPreview();
  }, [address, chainId, coinId, tradeIntent, clearSignPreview]);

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
