/**
 * PulseX quote runner — exact-in / exact-out + optional gas sketch.
 * Keeps PulseXTradePanel thin (sign stays in usePulseXTradeSign).
 */
import { useCallback } from "react";
import type { Address, Hex } from "viem";
import {
  parseAmount,
  prepareExactInSwap,
  prepareExactOutSwap,
  quoteExactIn,
  quoteExactOut,
} from "../chain/pulsex";
import { estimateGasViaRpc } from "../fees/pulsexHop";
import type { CoinDef } from "../modules/coins";
import { raceMs } from "../lib/raceMs";
import type { PulsexSwapMode } from "./TradeSwapInputs";

/** Quote button must not sit on Quoting forever (RPC budget / hung eth_call). */
export const PULSEX_QUOTE_MS = 15_000;
/** Gas estimate is optional — never hold the quote face for this. */
export const PULSEX_GAS_EST_MS = 6_000;

type Phase = "idle" | "quoting" | "preview" | "signing" | "done";

type Args = {
  rpcUrl: string;
  address: string | null;
  nodeId: string;
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountHuman: string;
  slippageBps: number;
  swapMode: PulsexSwapMode;
  feeOnTransfer: boolean;
  clearGas: () => void;
  setPhase: (p: Phase | ((prev: Phase) => Phase)) => void;
  setError: (e: string | null) => void;
  setTxHash: (h: string | null) => void;
  setQuoteOut: (v: bigint | null) => void;
  setQuoteIn: (v: bigint | null) => void;
  setGasEstimateWei: (v: bigint | null) => void;
  setGasEstimateAt: (v: number | null) => void;
  updateNodeData: (
    id: string,
    data: Record<string, unknown>,
  ) => void;
};

export function usePulseXTradeQuote(args: Args) {
  const {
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
  } = args;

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
                feeOnTransfer,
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
    [feeOnTransfer, rpcUrl, slippageBps, tokenIn, tokenOut],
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
    setError,
    setGasEstimateAt,
    setGasEstimateWei,
    setPhase,
    setQuoteIn,
    setQuoteOut,
    setTxHash,
    swapMode,
    tokenIn,
    tokenOut,
    updateNodeData,
  ]);

  return { runQuote, fetchSwapGasEstimate };
}
