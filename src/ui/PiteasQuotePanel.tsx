import { useCallback, useEffect, useMemo, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import type { Address, Hex } from "viem";
import { useDesk } from "../desk/DeskContext";
import { registerDeskQuote } from "../desk/deskQuoteBus";
import { raceMs } from "../lib/raceMs";
import { tradeModuleId } from "../modules/trade";
import {
  formatUnits,
  parseAmount,
  preparePiteasSwap,
  quotePiteas,
  readAllowance,
  tradeableCoins,
  type PiteasQuoteOk,
} from "../chain/piteas";
import {
  deskBroadcastHint,
  deskCanBroadcast,
  signAndBroadcastDesk,
} from "../lab/signDeskTx";
import { plainConnectError } from "../trezor/plainConnectError";
import { type ClearSignTxLine } from "./ClearSignTxSummary";
import { PiteasQuoteFace } from "./PiteasQuoteFace";
import { PiteasQuoteSignFace } from "./PiteasQuoteSignFace";
import type { PreparedPiteasSwap } from "../chain/piteas";
import {
  useDeskTradeLastQuote,
  useQuoteGate,
  useSyncTradeLastQuote,
} from "./useQuoteGate";

type Phase = "idle" | "quoting" | "preview" | "signing" | "done";

/** Aggregator HTTP can hang under desk polite budget — never leave Quoting forever. */
const PITEAS_QUOTE_MS = 15_000;

type PiteasPanelProps = { nodeId: string };

export function PiteasQuotePanel({ nodeId }: PiteasPanelProps) {
  const { updateNodeData } = useReactFlow();
  const { rpcUrl, address, addressSource, derivationPath, chainId, tradeIntent } =
    useDesk();
  const coins = useMemo(() => tradeableCoins(), []);
  const [tokenInId, setTokenInId] = useState("pls");
  const [tokenOutId, setTokenOutId] = useState("hex");
  const [amountHuman, setAmountHuman] = useState("1000");
  const [slippagePct, setSlippagePct] = useState(0.5);
  const quoteWaitSec = useQuoteGate("piteas");
  const { age: lastQuoteAge } = useDeskTradeLastQuote(nodeId, "piteas");
  const [quoteOut, setQuoteOut] = useState<bigint | null>(null);
  const [lastQuote, setLastQuote] = useState<PiteasQuoteOk | null>(null);
  const [routeHint, setRouteHint] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [signPreview, setSignPreview] = useState<ClearSignTxLine[] | null>(null);
  const [pendingSwap, setPendingSwap] = useState<PreparedPiteasSwap | null>(null);
  const [pendingAmountIn, setPendingAmountIn] = useState<bigint | null>(null);

  const tokenIn = coins.find((c) => c.id === tokenInId) ?? coins[0];
  const tokenOut =
    coins.find((c) => c.id === tokenOutId) ??
    coins.find((c) => c.id !== tokenIn.id) ??
    coins[1];

  const clearQuote = useCallback(() => {
    setQuoteOut(null);
    setLastQuote(null);
    setRouteHint(null);
    setTxHash(null);
  }, []);
  useSyncTradeLastQuote(nodeId, "piteas", clearQuote);

  useEffect(() => {
    if (!tradeIntent) return;
    const inOk = coins.some((c) => c.id === tradeIntent.inId);
    const outOk = coins.some((c) => c.id === tradeIntent.outId);
    if (!inOk || !outOk) return;
    setTokenInId(tradeIntent.inId);
    setTokenOutId(tradeIntent.outId);
    clearQuote();
  }, [tradeIntent, coins, clearQuote]);

  // Flip keeps slippage; clears quote
  const flip = useCallback(() => {
    setTokenInId(tokenOut.id);
    setTokenOutId(tokenIn.id);
    clearQuote();
  }, [tokenIn.id, tokenOut.id, clearQuote]);

  const runQuote = useCallback(async () => {
    setError(null);
    setTxHash(null);
    clearQuote();
    const amountIn = parseAmount(amountHuman, tokenIn.decimals);
    if (amountIn === null) {
      setError("bad amount");
      return;
    }
    setPhase("quoting");
    try {
      const q = await raceMs(
        quotePiteas(tokenIn, tokenOut, amountIn, {
          allowedSlippage: slippagePct,
          account: address as Address | undefined,
        }),
        PITEAS_QUOTE_MS,
        "timeout — aggregator did not answer",
      );
      if (!q.ok) {
        setError(q.error);
        return;
      }
      setQuoteOut(q.amountOut);
      setLastQuote(q);
      updateNodeData(nodeId, {
        lastQuote: {
          amountInWei: amountIn.toString(),
          amountOutWei: q.amountOut.toString(),
          at: Date.now(),
          venueId: "piteas",
          /** hours-003 — sticky until next quote */
          ...(q.router ? { router: q.router } : {}),
        },
      });
      const protos = q.summary.protocols;
      const hops = protos.length;
      setRouteHint(
        hops === 1
          ? `one-hop · ${protos[0]}`
          : hops > 1
            ? `multi-hop (${hops}) · ${protos.join(" → ")}`
            : q.summary.gasUseEstimate != null
              ? `gas est ~${q.summary.gasUseEstimate}`
              : "aggregator route",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "quote failed");
    } finally {
      setPhase("idle");
    }
  }, [
    address,
    amountHuman,
    clearQuote,
    nodeId,
    slippagePct,
    tokenIn,
    tokenOut,
    updateNodeData,
  ]);

  useEffect(
    () => registerDeskQuote(tradeModuleId("piteas"), () => void runQuote()),
    [runQuote],
  );

  const clearPreview = useCallback(() => {
    setSignPreview(null);
    setPendingSwap(null);
    setPendingAmountIn(null);
    setPhase((p) => (p === "preview" || p === "signing" ? "idle" : p));
  }, []);

  const runSwap = useCallback(async () => {
    setError(null);
    setTxHash(null);
    clearPreview();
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
    let q: Awaited<ReturnType<typeof quotePiteas>>;
    try {
      q = await raceMs(
        quotePiteas(tokenIn, tokenOut, amountIn, {
          allowedSlippage: slippagePct,
          account: address as Address,
        }),
        PITEAS_QUOTE_MS,
        "timeout — aggregator did not answer",
      );
    } catch (e) {
      setPhase("idle");
      setError(e instanceof Error ? e.message : "quote failed");
      return;
    }
    if (!q.ok) {
      setPhase("idle");
      setError(q.error);
      return;
    }
    setQuoteOut(q.amountOut);
    setLastQuote(q);

    const prep = preparePiteasSwap({ quote: q, tokenIn, amountIn });
    if (!prep.ok) {
      setPhase("idle");
      setError(prep.error);
      return;
    }
    const prepared = prep.prepared;

    const lines: ClearSignTxLine[] = [];
    if (prepared.needsApprove && prepared.approveTo && prepared.approveData) {
      const allow = await readAllowance(
        rpcUrl,
        prepared.approveTo,
        address as Address,
        prepared.router,
      );
      if (!allow.ok) {
        setPhase("idle");
        setError(allow.error);
        return;
      }
      if (allow.allowance < amountIn) {
        lines.push({
          chainId,
          label: `Approve ${formatUnits(amountIn, tokenIn.decimals)} ${tokenIn.symbol} for Piteas quote spender`,
          to: prepared.approveTo,
          valueWei: 0n,
          data: prepared.approveData,
        });
      }
    }
    const estimatedMin = q.summary.amountOutMin === undefined
      ? ""
      : ` · calculated slippage floor ${formatUnits(BigInt(q.summary.amountOutMin), tokenOut.decimals)} ${tokenOut.symbol}`;
    lines.push({
      chainId,
      label: `Piteas swap ${formatUnits(amountIn, tokenIn.decimals)} ${tokenIn.symbol} · quoted output ${formatUnits(q.amountOut, tokenOut.decimals)} ${tokenOut.symbol}${estimatedMin}`,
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
    slippagePct,
    tokenIn,
    tokenOut,
  ]);

  const canBroadcast = deskCanBroadcast({
    addressSource,
    rpcUrl,
    from: address,
  });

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

    if (prepared.needsApprove && prepared.approveTo && prepared.approveData) {
      const allow = await readAllowance(
        rpcUrl,
        prepared.approveTo,
        address as Address,
        prepared.router,
      );
      if (!allow.ok) {
        setPhase("preview");
        setError(allow.error);
        return;
      }
      if (allow.allowance < amountIn) {
        if (!signPreview?.some(line => line.to === prepared.approveTo && line.data === prepared.approveData)) {
          clearPreview();
          setPhase("idle");
          setError("Allowance changed. Preview the swap again to review the approval.");
          return;
        }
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
    clearPreview,
    address,
    addressSource,
    canBroadcast,
    chainId,
    derivationPath,
    pendingAmountIn,
    pendingSwap,
    rpcUrl,
  ]);

  const quoted = quoteOut !== null && lastQuote !== null;
  const lawHint = quoted
    ? canBroadcast && addressSource === "lab"
      ? "quoted · Anvil sim ready"
      : addressSource === "lab"
        ? "quoted · Practice money preview path"
        : "quoted · build preview before sign"
    : canBroadcast && addressSource === "lab"
      ? "quote first · Anvil sim can broadcast"
      : addressSource === "lab"
        ? "quote first · preview calldata (Anvil :8545 + #0 to send)"
        : "quote first · preview then sign on device";

  return (
    <div className="pulsex-trade nodrag">
      <PiteasQuoteFace
        lawHint={lawHint}
        coins={coins}
        tokenIn={tokenIn}
        tokenOut={tokenOut}
        amountHuman={amountHuman}
        slippagePct={slippagePct}
        quoteOut={quoteOut}
        routeHint={routeHint}
        onTokenInChange={(id) => {
          setTokenInId(id);
          clearQuote();
        }}
        onTokenOutChange={(id) => {
          setTokenOutId(id);
          clearQuote();
        }}
        onFlip={flip}
        onAmountChange={(value) => {
          setAmountHuman(value);
          clearQuote();
        }}
        onSlippageChange={(pct) => {
          setSlippagePct(pct);
          clearQuote();
        }}
      />
      <PiteasQuoteSignFace
        rpcUrl={rpcUrl}
        address={address}
        addressSource={addressSource}
        canBroadcast={canBroadcast}
        phase={phase}
        quoted={quoted}
        quoteWaitSec={quoteWaitSec}
        lastQuoteAge={lastQuoteAge}
        lastRouter={lastQuote?.router ?? null}
        signPreview={signPreview}
        error={error}
        txHash={txHash}
        tokenOutAddress={
          coins.find((c) => c.id === tokenOutId)?.address ?? null
        }
        amountHuman={amountHuman}
        onQuote={() => void runQuote()}
        onConfirmSign={() => void runConfirmSign()}
        onClearPreview={clearPreview}
        onSwap={() => void runSwap()}
      />
    </div>
  );
}
