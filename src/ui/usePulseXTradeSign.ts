import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import type { Address, Hex } from "viem";
import {
  parseAmount,
  prepareExactInSwap,
  prepareExactOutSwap,
  quoteExactIn,
  quoteExactOut,
  readAllowance,
  PULSEX_V2_ROUTER,
  type PreparedSwap,
} from "../chain/pulsex";
import type { AddressSource } from "../desk/DeskContext";
import {
  deskBroadcastHint,
  deskCanBroadcast,
  signAndBroadcastDesk,
} from "../lab/signDeskTx";
import { plainConnectError } from "../trezor/plainConnectError";
import type { CoinDef } from "../modules/coins";
import type { ClearSignTxLine } from "./ClearSignTxSummary";
import type { PulsexSwapMode } from "./TradeSwapInputs";

type TradePhase = "idle" | "quoting" | "preview" | "signing" | "done";

export function usePulseXTradeSign(args: {
  rpcUrl: string;
  address: string | null;
  addressSource: AddressSource;
  derivationPath: string | null;
  chainId: number;
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountHuman: string;
  slippageBps: number;
  swapMode: PulsexSwapMode;
  feeOnTransfer: boolean;
  setPhase: Dispatch<SetStateAction<TradePhase>>;
  setError: (msg: string | null) => void;
  setTxHash: (hash: string | null) => void;
  setQuoteOut: (v: bigint | null) => void;
  setQuoteIn: (v: bigint | null) => void;
  setGasEstimateWei: (v: bigint | null) => void;
  setGasEstimateAt: (v: number | null) => void;
  fetchSwapGasEstimate: (
    amountIn: bigint,
    amountOut: bigint,
    from: Address,
    mode: PulsexSwapMode,
  ) => Promise<bigint | null>;
}) {
  const {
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
  } = args;

  const [signPreview, setSignPreview] = useState<ClearSignTxLine[] | null>(null);
  const [pendingSwap, setPendingSwap] = useState<PreparedSwap | null>(null);
  const [pendingSpendCap, setPendingSpendCap] = useState<bigint | null>(null);

  const canBroadcast = deskCanBroadcast({
    addressSource,
    rpcUrl,
    from: address,
  });

  const clearPreview = useCallback(() => {
    setSignPreview(null);
    setPendingSwap(null);
    setPendingSpendCap(null);
    setPhase((p) => (p === "preview" || p === "signing" ? "idle" : p));
  }, [setPhase]);

  const runSwap = useCallback(async () => {
    setError(null);
    setTxHash(null);
    clearPreview();
    if (!address) {
      setError("Set a signer — Practice money (top bar) or Wallet module export");
      return;
    }

    setPhase("quoting");

    let prepared: PreparedSwap;
    let spendCap: bigint;

    if (swapMode === "exactIn") {
      const amountIn = parseAmount(amountHuman, tokenIn.decimals);
      if (amountIn === null) {
        setPhase("idle");
        setError("bad amount");
        return;
      }
      const q = await quoteExactIn(rpcUrl, tokenIn, tokenOut, amountIn);
      if (!q.ok) {
        setPhase("idle");
        setError(q.error);
        return;
      }
      setQuoteOut(q.amountOut);
      setQuoteIn(null);
      const gas = await fetchSwapGasEstimate(
        amountIn,
        q.amountOut,
        address as Address,
        "exactIn",
      );
      setGasEstimateWei(gas);
      setGasEstimateAt(gas != null ? Date.now() : null);
      prepared = prepareExactInSwap({
        tokenIn,
        tokenOut,
        amountIn,
        amountOut: q.amountOut,
        recipient: address as Address,
        slippageBps,
        feeOnTransfer,
      });
      spendCap = amountIn;
    } else {
      const amountOut = parseAmount(amountHuman, tokenOut.decimals);
      if (amountOut === null) {
        setPhase("idle");
        setError("bad amount");
        return;
      }
      const q = await quoteExactOut(rpcUrl, tokenIn, tokenOut, amountOut);
      if (!q.ok) {
        setPhase("idle");
        setError(q.error);
        return;
      }
      setQuoteIn(q.amountIn);
      setQuoteOut(null);
      const gas = await fetchSwapGasEstimate(
        q.amountIn,
        amountOut,
        address as Address,
        "exactOut",
      );
      setGasEstimateWei(gas);
      setGasEstimateAt(gas != null ? Date.now() : null);
      prepared = prepareExactOutSwap({
        tokenIn,
        tokenOut,
        amountOut,
        amountIn: q.amountIn,
        recipient: address as Address,
        slippageBps,
      });
      spendCap = prepared.amountInMax ?? q.amountIn;
    }

    const lines: ClearSignTxLine[] = [];
    if (prepared.needsApprove && prepared.approveTo && prepared.approveData) {
      const allow = await readAllowance(
        rpcUrl,
        prepared.approveTo,
        address as Address,
        PULSEX_V2_ROUTER,
      );
      if (!allow.ok) {
        setPhase("idle");
        setError(allow.error);
        return;
      }
      if (allow.allowance < spendCap) {
        lines.push({
          chainId,
          label: `Approve ${tokenIn.symbol} for Router02`,
          to: prepared.approveTo,
          valueWei: 0n,
          data: prepared.approveData,
        });
      }
    }
    lines.push({
      chainId,
      label:
        swapMode === "exactOut"
          ? `Exact-out ${tokenIn.symbol} → ${tokenOut.symbol}`
          : feeOnTransfer
            ? `Swap (FoT) ${tokenIn.symbol} → ${tokenOut.symbol}`
            : `Swap ${tokenIn.symbol} → ${tokenOut.symbol}`,
      to: prepared.to,
      valueWei: prepared.value,
      data: prepared.data as Hex,
    });

    setSignPreview(lines);
    setPendingSwap(prepared);
    setPendingSpendCap(spendCap);
    setPhase("preview");
  }, [
    chainId,
    address,
    amountHuman,
    clearPreview,
    feeOnTransfer,
    fetchSwapGasEstimate,
    rpcUrl,
    setError,
    setGasEstimateAt,
    setGasEstimateWei,
    setPhase,
    setQuoteIn,
    setQuoteOut,
    setTxHash,
    slippageBps,
    swapMode,
    tokenIn,
    tokenOut,
  ]);

  const runConfirmSign = useCallback(async () => {
    if (!pendingSwap || pendingSpendCap === null || !address) return;
    if (!canBroadcast) {
      setError(deskBroadcastHint({ addressSource, rpcUrl, from: address }));
      return;
    }

    setPhase("signing");
    const prepared = pendingSwap;
    const spendCap = pendingSpendCap;
    const errOf = (e: string) =>
      addressSource === "trezor" ? plainConnectError(e) : e;

    /** hours-042 — if the quote moved, do not sign the old minimum */
    if (swapMode === "exactIn") {
      const amountIn = parseAmount(amountHuman, tokenIn.decimals);
      if (amountIn === null) {
        setPhase("preview");
        setError("bad amount");
        return;
      }
      const fresh = await quoteExactIn(rpcUrl, tokenIn, tokenOut, amountIn);
      if (!fresh.ok) {
        setPhase("preview");
        setError(fresh.error);
        return;
      }
      const slip = BigInt(Math.max(0, Math.min(10_000, slippageBps)));
      const freshMin =
        fresh.amountOut - (fresh.amountOut * slip) / 10_000n;
      if (freshMin !== prepared.amountOutMin) {
        setQuoteOut(fresh.amountOut);
        setSignPreview(null);
        setPendingSwap(null);
        setPendingSpendCap(null);
        setPhase("idle");
        setError(
          "Quote moved — minimum received no longer matches. Quote again.",
        );
        return;
      }
    } else {
      const amountOut = parseAmount(amountHuman, tokenOut.decimals);
      if (amountOut === null) {
        setPhase("preview");
        setError("bad amount");
        return;
      }
      const fresh = await quoteExactOut(rpcUrl, tokenIn, tokenOut, amountOut);
      if (!fresh.ok) {
        setPhase("preview");
        setError(fresh.error);
        return;
      }
      if (
        prepared.amountInMax != null &&
        fresh.amountIn > prepared.amountInMax
      ) {
        setQuoteIn(fresh.amountIn);
        setSignPreview(null);
        setPendingSwap(null);
        setPendingSpendCap(null);
        setPhase("idle");
        setError("Quote moved — max sell no longer covers it. Quote again.");
        return;
      }
    }

    if (prepared.needsApprove && prepared.approveTo && prepared.approveData) {
      const allow = await readAllowance(
        rpcUrl,
        prepared.approveTo,
        address as Address,
        PULSEX_V2_ROUTER,
      );
      if (!allow.ok) {
        setPhase("preview");
        setError(allow.error);
        return;
      }
      if (allow.allowance < spendCap) {
        const appr = await signAndBroadcastDesk({
          reviewed: signPreview,
          rpcUrl,
          from: address as Address,
          addressSource,
          derivationPath,
          tx: {
            to: prepared.approveTo,
            data: prepared.approveData,
            value: 0n,
            chainId,
          },
        });
        if (!appr.ok) {
          setError(`approve: ${errOf(appr.error)}`);
          setPhase("preview");
          return;
        }
      }
    }

    const swap = await signAndBroadcastDesk({
      reviewed: signPreview,
      rpcUrl,
      from: address as Address,
      addressSource,
      derivationPath,
      tx: {
        to: prepared.to,
        data: prepared.data as Hex,
        value: prepared.value,
        chainId,
      },
    });

    if (!swap.ok) {
      setError(errOf(swap.error));
      setPhase("preview");
      return;
    }

    setTxHash(swap.hash);
    setSignPreview(null);
    setPendingSwap(null);
    setPendingSpendCap(null);
    setPhase("done");
  }, [
    signPreview,
    address,
    addressSource,
    amountHuman,
    canBroadcast,
    chainId,
    derivationPath,
    pendingSpendCap,
    pendingSwap,
    rpcUrl,
    setError,
    setPhase,
    setQuoteIn,
    setQuoteOut,
    setTxHash,
    slippageBps,
    swapMode,
    tokenIn,
    tokenOut,
  ]);

  return {
    signPreview,
    canBroadcast,
    runSwap,
    runConfirmSign,
    clearPreview,
  };
}