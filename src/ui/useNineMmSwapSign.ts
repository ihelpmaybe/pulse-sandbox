import { useCallback, useMemo } from "react";
import type { Address, Hex } from "viem";
import {
  NINE_MM_V2_ROUTER,
  NINE_MM_V3_SWAP_ROUTER,
  parseAmount,
  prepareNineMmV2ExactInSwap,
  prepareNineMmV3ExactInSwap,
  quoteNineMm,
  type NineMmQuoteOk,
  type PreparedSwap,
} from "../chain/nineMm";
import { readAllowance } from "../chain/pulsex";
import type { CoinDef } from "../modules/coins";
import {
  deskBroadcastHint,
  deskCanBroadcast,
  signAndBroadcastDesk,
  type DeskAddressSource,
} from "../lab/signDeskTx";
import { plainConnectError } from "../trezor/plainConnectError";
import type { ClearSignTxLine } from "./ClearSignTxSummary";

type Phase = "idle" | "quoting" | "preview" | "signing" | "done";

type Params = {
  rpcUrl: string;
  address: string | null;
  addressSource: DeskAddressSource;
  derivationPath: string | null;
  chainId: number;
  amountHuman: string;
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  slippageBps: number;
  stampQuote: (amountIn: bigint, q: NineMmQuoteOk) => void;
  clearPreview: () => void;
  pendingSwap: PreparedSwap | null;
  pendingAmountIn: bigint | null;
  setError: (e: string | null) => void;
  setPhase: (p: Phase) => void;
  signPreview: ClearSignTxLine[] | null;
  setSignPreview: (lines: ClearSignTxLine[] | null) => void;
  setPendingSwap: (s: PreparedSwap | null) => void;
  setPendingAmountIn: (n: bigint | null) => void;
  setTxHash: (h: string | null) => void;
};

export function useNineMmSwapSign(params: Params) {
  const {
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
    signPreview,
    setSignPreview,
    setPendingSwap,
    setPendingAmountIn,
    setTxHash,
  } = params;

  const canBroadcast = useMemo(
    () =>
      deskCanBroadcast({
        addressSource,
        rpcUrl,
        from: address,
      }),
    [address, addressSource, rpcUrl],
  );

  const runBuildPreview = useCallback(async () => {
    setError(null);
    clearPreview();
    if (!rpcUrl) {
      setError("desk network endpoint missing");
      return;
    }
    if (!address) {
      setError("Set a signer — Practice money (top bar) or Wallet module export");
      return;
    }
    const amountIn = parseAmount(amountHuman, tokenIn.decimals);
    if (amountIn === null) {
      setError("bad amount");
      return;
    }

    setPhase("quoting");
    const q = await quoteNineMm(rpcUrl, tokenIn, tokenOut, amountIn);
    if (!q.ok) {
      setPhase("idle");
      setError(q.error);
      return;
    }
    stampQuote(amountIn, q);

    const spender =
      q.route === "v3" ? NINE_MM_V3_SWAP_ROUTER : NINE_MM_V2_ROUTER;
    const prepared =
      q.route === "v3"
        ? q.v3PathHex
          ? prepareNineMmV3ExactInSwap({
              tokenIn,
              tokenOut,
              amountIn,
              amountOut: q.amountOut,
              recipient: address as Address,
              slippageBps,
              v3PathHex: q.v3PathHex,
            })
          : null
        : prepareNineMmV2ExactInSwap({
            tokenIn,
            tokenOut,
            amountIn,
            amountOut: q.amountOut,
            recipient: address as Address,
            slippageBps,
          });
    if (!prepared) {
      setPhase("idle");
      setError("best route was V3 but path bytes missing — re-quote");
      return;
    }

    const routeLabel = q.route === "v3" ? "9mm V3" : "9mm V2";
    const approvalSpender = prepared.approvalSpender ?? spender;

    const lines: ClearSignTxLine[] = [];
    if (prepared.needsApprove && prepared.approveTo && prepared.approveData) {
      const allow = await readAllowance(
        rpcUrl,
        prepared.approveTo,
        address as Address,
        approvalSpender,
      );
      if (!allow.ok) {
        setPhase("idle");
        setError(allow.error);
        return;
      }
      if (allow.allowance < amountIn) {
        lines.push({
          chainId,
          label: `Approve ${tokenIn.symbol} for ${routeLabel}`,
          to: prepared.approveTo,
          valueWei: 0n,
          data: prepared.approveData,
        });
      }
    }
    lines.push({
      chainId,
      label: `Swap ${tokenIn.symbol} → ${tokenOut.symbol} (${routeLabel})`,
      to: prepared.to,
      valueWei: prepared.value,
      data: prepared.data as Hex,
    });

    setSignPreview(lines);
    setPendingSwap(prepared);
    setPendingAmountIn(amountIn);
    setPhase("preview");
  }, [
    chainId,
    address,
    amountHuman,
    clearPreview,
    rpcUrl,
    slippageBps,
    stampQuote,
    setError,
    setPendingAmountIn,
    setPendingSwap,
    setPhase,
    setSignPreview,
    tokenIn,
    tokenOut,
  ]);

  const runConfirmSign = useCallback(async () => {
    if (!pendingSwap || pendingAmountIn === null || !address) return;
    if (!canBroadcast) {
      setError(deskBroadcastHint({ addressSource, rpcUrl, from: address }));
      return;
    }

    setPhase("signing");
    const prepared = pendingSwap;
    const amountIn = pendingAmountIn;
    const errOf = (e: string) =>
      addressSource === "trezor" ? plainConnectError(e) : e;

    const approvalSpender =
      prepared.approvalSpender ??
      (prepared.route === "v3" ? NINE_MM_V3_SWAP_ROUTER : NINE_MM_V2_ROUTER);

    if (prepared.needsApprove && prepared.approveTo && prepared.approveData) {
      const allow = await readAllowance(
        rpcUrl,
        prepared.approveTo,
        address as Address,
        approvalSpender,
      );
      if (!allow.ok) {
        setPhase("preview");
        setError(allow.error);
        return;
      }
      if (allow.allowance < amountIn) {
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
    setPendingAmountIn(null);
    setPhase("done");
  }, [
    signPreview,
    address,
    addressSource,
    canBroadcast,
    chainId,
    derivationPath,
    pendingAmountIn,
    pendingSwap,
    rpcUrl,
    setError,
    setPendingAmountIn,
    setPendingSwap,
    setPhase,
    setSignPreview,
    setTxHash,
  ]);

  return { canBroadcast, runBuildPreview, runConfirmSign };
}