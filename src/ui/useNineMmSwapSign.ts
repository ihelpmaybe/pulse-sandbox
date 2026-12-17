import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { Address, Hex } from "viem";
import {
  NINE_MM_V2_ROUTER,
  NINE_MM_V3_SWAP_ROUTER,
  parseAmount,
  prepareNineMmV2ExactInSwap,
  prepareNineMmV3ExactInSwap,
  quoteNineMm,
  quoteNineMmV2ExactOut,
  type NineMmQuoteOk,
  type NineMmV2ExactOutOk,
  type PreparedSwap,
} from "../chain/nineMm";
import { prepareNineMmV2ExactOutPlan } from "../chain/actions/nineMmSwap";
import { maxExactOutInput } from "../chain/pulsexExactOut";
import { readAllowance } from "../chain/pulsex";
import { raceMs } from "../lib/raceMs";
import type { CoinDef } from "../modules/coins";
import {
  deskBroadcastHint,
  deskCanBroadcast,
  signAndBroadcastDesk,
  type DeskAddressSource,
} from "../lab/signDeskTx";
import { plainConnectError } from "../trezor/plainConnectError";
import type { ClearSignTxLine } from "./ClearSignTxSummary";

export type NineMmSwapMode = "exactIn" | "exactOut";

type Phase = "idle" | "quoting" | "preview" | "signing" | "done";

const NINE_MM_PREVIEW_QUOTE_MS = 20_000;

type Params = {
  rpcUrl: string;
  address: string | null;
  addressSource: DeskAddressSource;
  derivationPath: string | null;
  chainId: number;
  swapMode: NineMmSwapMode;
  amountHuman: string;
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  slippageBps: number;
  invalidateQuote: () => void;
  stampExactInQuote: (amountIn: bigint, q: NineMmQuoteOk) => void;
  stampExactOutQuote: (amountOut: bigint, q: NineMmV2ExactOutOk) => void;
  setError: (e: string | null) => void;
  setPhase: Dispatch<SetStateAction<Phase>>;
  setTxHash: (h: string | null) => void;
};

export function useNineMmSwapSign(params: Params) {
  const {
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
    invalidateQuote,
    stampExactInQuote,
    stampExactOutQuote,
    setError,
    setPhase,
    setTxHash,
  } = params;

  const [signPreview, setSignPreview] = useState<ClearSignTxLine[] | null>(
    null,
  );
  const [pendingSwap, setPendingSwap] = useState<PreparedSwap | null>(null);
  const [pendingSpendCap, setPendingSpendCap] = useState<bigint | null>(null);
  const mountedRef = useRef(true);
  const reqIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const canBroadcast = useMemo(
    () =>
      deskCanBroadcast({
        addressSource,
        rpcUrl,
        from: address,
      }),
    [address, addressSource, rpcUrl],
  );

  const clearPreview = useCallback(() => {
    reqIdRef.current += 1;
    setSignPreview(null);
    setPendingSwap(null);
    setPendingSpendCap(null);
    setPhase((p) =>
      p === "preview" || p === "signing" || p === "quoting" ? "idle" : p,
    );
  }, [setPhase]);

  const runBuildPreview = useCallback(async () => {
    setError(null);
    setTxHash(null);
    invalidateQuote();
    clearPreview();
    if (!rpcUrl) {
      setError("desk network endpoint missing");
      return;
    }
    if (!address) {
      setError("Set a signer — Practice money (top bar) or Wallet module export");
      return;
    }

    const reqId = ++reqIdRef.current;
    const isCurrent = () => mountedRef.current && reqIdRef.current === reqId;

    try {
      let prepared: PreparedSwap;
      let spendCap: bigint;
      let approveLabel: string;
      let swapLabel: string;
      let approvalSpender: Address;

      if (swapMode === "exactOut") {
        const amountOut = parseAmount(amountHuman, tokenOut.decimals);
        if (amountOut === null || amountOut <= 0n) {
          setError("bad amount");
          return;
        }
        setPhase("quoting");
        const q = await raceMs(
          quoteNineMmV2ExactOut(rpcUrl, tokenIn, tokenOut, amountOut),
          NINE_MM_PREVIEW_QUOTE_MS,
          "9mm V2 exact-out quote timed out — RPC busy; retry",
        );
        if (!isCurrent()) return;
        if (!q.ok) {
          setPhase("idle");
          setError(q.error);
          return;
        }
        stampExactOutQuote(amountOut, q);

        const plan = prepareNineMmV2ExactOutPlan({
          tokenIn,
          tokenOut,
          amountOutHuman: amountHuman,
          amountIn: q.amountIn,
          recipient: address as Address,
          slippageBps,
        });
        if ("error" in plan) {
          setPhase("idle");
          setError(plan.error);
          return;
        }
        const approveStep = plan.steps.length > 1 ? plan.steps[0] : undefined;
        const swapStep = plan.steps[plan.steps.length - 1];
        if (!swapStep?.to) {
          setPhase("idle");
          setError("empty 9mm V2 exact-out swap plan");
          return;
        }
        const approveTo = approveStep?.to;
        const amountInMax = maxExactOutInput(q.amountIn, slippageBps);
        prepared = {
          to: swapStep.to,
          data: swapStep.data,
          value: swapStep.value,
          path: q.pathV2,
          amountOutMin: 0n,
          amountInMax,
          needsApprove: Boolean(approveStep && approveTo),
          approveTo,
          approveData: approveStep?.data,
          tokenInAddress: approveTo,
          approvalSpender: NINE_MM_V2_ROUTER,
          route: "v2",
        };
        spendCap = amountInMax;
        approveLabel = approveStep?.label ?? `Approve ${tokenIn.symbol} for 9mm V2`;
        swapLabel = `9mm V2 · ${swapStep.label}`;
        approvalSpender = NINE_MM_V2_ROUTER;
      } else {
        const amountIn = parseAmount(amountHuman, tokenIn.decimals);
        if (amountIn === null || amountIn <= 0n) {
          setError("bad amount");
          return;
        }
        setPhase("quoting");
        const q = await raceMs(
          quoteNineMm(rpcUrl, tokenIn, tokenOut, amountIn),
          NINE_MM_PREVIEW_QUOTE_MS,
          "9mm quote timed out — RPC busy; retry",
        );
        if (!isCurrent()) return;
        if (!q.ok) {
          setPhase("idle");
          setError(q.error);
          return;
        }
        stampExactInQuote(amountIn, q);

        const spender =
          q.route === "v3" ? NINE_MM_V3_SWAP_ROUTER : NINE_MM_V2_ROUTER;
        const built =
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
        if (!built) {
          setPhase("idle");
          setError("best route was V3 but path bytes missing — re-quote");
          return;
        }
        const routeLabel = q.route === "v3" ? "9mm V3" : "9mm V2";
        prepared = built;
        spendCap = amountIn;
        approveLabel = `Approve ${tokenIn.symbol} for ${routeLabel}`;
        swapLabel = `Swap ${tokenIn.symbol} → ${tokenOut.symbol} (${routeLabel})`;
        approvalSpender = built.approvalSpender ?? spender;
      }

      const lines: ClearSignTxLine[] = [];
      if (prepared.needsApprove && prepared.approveTo && prepared.approveData) {
        const allow = await readAllowance(
          rpcUrl,
          prepared.approveTo,
          address as Address,
          approvalSpender,
        );
        if (!isCurrent()) return;
        if (!allow.ok) {
          setPhase("idle");
          setError(allow.error);
          return;
        }
        if (allow.allowance < spendCap) {
          lines.push({
            chainId,
            label: approveLabel,
            to: prepared.approveTo,
            valueWei: 0n,
            data: prepared.approveData,
          });
        }
      }
      lines.push({
        chainId,
        label: swapLabel,
        to: prepared.to,
        valueWei: prepared.value,
        data: prepared.data as Hex,
      });

      setSignPreview(lines);
      setPendingSwap(prepared);
      setPendingSpendCap(spendCap);
      setPhase("preview");
    } catch (e) {
      if (!isCurrent()) return;
      setPhase("idle");
      setError(e instanceof Error ? e.message : "preview failed");
    }
  }, [
    address, amountHuman, chainId, clearPreview, invalidateQuote, rpcUrl,
    setError, setPhase, setTxHash, slippageBps, stampExactInQuote,
    stampExactOutQuote, swapMode, tokenIn, tokenOut,
  ]);

  const runConfirmSign = useCallback(async () => {
    if (!pendingSwap || pendingSpendCap === null || !address) return;
    if (!canBroadcast) {
      setError(deskBroadcastHint({ addressSource, rpcUrl, from: address }));
      return;
    }

    const reqId = ++reqIdRef.current;
    const isCurrent = () => mountedRef.current && reqIdRef.current === reqId;

    setPhase("signing");
    const prepared = pendingSwap;
    const spendCap = pendingSpendCap;
    const reviewed = signPreview;
    const errOf = (e: string) =>
      addressSource === "trezor" ? plainConnectError(e) : e;

    const approvalSpender =
      prepared.approvalSpender ??
      (prepared.route === "v3" ? NINE_MM_V3_SWAP_ROUTER : NINE_MM_V2_ROUTER);

    try {
      if (prepared.needsApprove && prepared.approveTo && prepared.approveData) {
        const allow = await readAllowance(
          rpcUrl,
          prepared.approveTo,
          address as Address,
          approvalSpender,
        );
        if (!isCurrent()) return;
        if (!allow.ok) {
          setPhase("preview");
          setError(allow.error);
          return;
        }
        if (allow.allowance < spendCap) {
          const appr = await signAndBroadcastDesk({
            reviewed,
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
          if (!isCurrent()) return;
          if (!appr.ok) {
            setError(`approve: ${errOf(appr.error)}`);
            setPhase("preview");
            return;
          }
        }
      }

      if (!isCurrent()) return;
      const swap = await signAndBroadcastDesk({
        reviewed,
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

      if (!mountedRef.current) return;
      if (!swap.ok) {
        if (!isCurrent()) return;
        setError(errOf(swap.error));
        setPhase("preview");
        return;
      }

      setTxHash(swap.hash);
      setSignPreview(null);
      setPendingSwap(null);
      setPendingSpendCap(null);
      setPhase("done");
    } catch (e) {
      if (!isCurrent()) return;
      setError(errOf(e instanceof Error ? e.message : "sign failed"));
      setPhase("preview");
    }
  }, [
    address,
    addressSource,
    canBroadcast,
    chainId,
    derivationPath,
    pendingSpendCap,
    pendingSwap,
    rpcUrl,
    setError,
    setPhase,
    setTxHash,
    signPreview,
  ]);

  return {
    signPreview,
    canBroadcast,
    clearPreview,
    runBuildPreview,
    runConfirmSign,
  };
}