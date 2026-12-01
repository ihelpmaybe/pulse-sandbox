import { useCallback, useEffect, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { useDesk } from "../desk/DeskContext";
import {
  LIBERTY_DST_CHAIN,
  LIBERTY_OUTBOUND_DSTS,
  LIBERTY_QUOTE_FALLBACK_RECIPIENT,
  LIBERTY_SRC_CHAIN_PULSE,
  LIBERTY_SRC_CHAINS,
  quoteLiberty,
  warnLibertyQuoteTo,
  type LibertyQuoteDirection,
  type LibertyQuoteOk,
} from "../chain/liberty";
import {
  patchLibertyFeePack,
  type LibertyNodeData,
} from "../modules/liberty";
import { useQuoteGate } from "./useQuoteGate";
import { LibertySettleFold } from "./LibertySettleFold";

type Props = {
  nodeId: string;
  data: LibertyNodeData;
};

/** USDC human → 6-decimal smallest units. */
function usdcToUnits(human: string): string | null {
  const t = human.trim();
  if (!t || !/^\d+(\.\d{1,6})?$/.test(t)) return null;
  const [w, f = ""] = t.split(".");
  const frac = (f + "000000").slice(0, 6);
  const units = `${w}${frac}`.replace(/^0+(?=\d)/, "");
  return units || "0";
}

function initialSrcChain(data: LibertyNodeData): number {
  if (data.preferredSrcChain != null) return data.preferredSrcChain;
  if (data.lastQuote?.direction === "outbound") return LIBERTY_SRC_CHAIN_PULSE;
  return data.lastQuote?.srcChain ?? 42161;
}

export function LibertyQuotePanel({ nodeId, data }: Props) {
  const { address } = useDesk();
  const { updateNodeData } = useReactFlow();
  const quoteWaitSec = useQuoteGate("liberty");
  const [direction, setDirection] = useState<LibertyQuoteDirection>(
    data.lastQuote?.direction ?? "inbound",
  );
  const [srcChain, setSrcChain] = useState(() => initialSrcChain(data));
  const [dstChain, setDstChain] = useState(
    data.lastQuote?.dstChain ?? LIBERTY_OUTBOUND_DSTS[0]!.id,
  );
  const [amountHuman, setAmountHuman] = useState("1000");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [routerWarn, setRouterWarn] = useState<string | null>(null);
  const [quote, setQuote] = useState<LibertyQuoteOk | null>(null);

  /* Chip → From-chain (LibertyNode writes preferredSrcChain). */
  useEffect(() => {
    const pref = data.preferredSrcChain;
    if (pref == null) return;
    setDirection("inbound");
    setSrcChain(pref);
    setQuote(null);
    setError(null);
  }, [data.preferredSrcChain]);

  const onDirection = useCallback((d: LibertyQuoteDirection) => {
    setDirection(d);
    setQuote(null);
    setError(null);
    if (d === "outbound") {
      setSrcChain(LIBERTY_SRC_CHAIN_PULSE);
    } else if (srcChain === LIBERTY_SRC_CHAIN_PULSE) {
      setSrcChain(data.preferredSrcChain ?? 42161);
    }
  }, [data.preferredSrcChain, srcChain]);

  const onSrcChain = useCallback(
    (id: number) => {
      setSrcChain(id);
      updateNodeData(nodeId, { preferredSrcChain: id });
    },
    [nodeId, updateNodeData],
  );

  const run = useCallback(async () => {
    setError(null);
    setRouterWarn(null);
    setQuote(null);
    const amount = usdcToUnits(amountHuman);
    if (!amount || amount === "0") {
      setError("amount like 1000 or 10.5");
      return;
    }
    const recipient = address || LIBERTY_QUOTE_FALLBACK_RECIPIENT;
    const inbound = direction === "inbound";
    setBusy(true);
    const q = await quoteLiberty({
      amount,
      srcChain: inbound ? srcChain : LIBERTY_SRC_CHAIN_PULSE,
      dstChain: inbound ? LIBERTY_DST_CHAIN : dstChain,
      recipient,
    });
    setBusy(false);
    if (!q.ok) {
      setError(q.error);
      setQuote(null);
      /* hours-114 — failure is failure, not a cached success on the face */
      updateNodeData(nodeId, { lastQuote: null });
      return;
    }
    setQuote(q);
    void warnLibertyQuoteTo(q.to).then((w) => {
      if (w) setRouterWarn(w);
    });

    const bps = Math.round(q.protocolPct * 100);
    const next = patchLibertyFeePack(data.feePack, "liberty-service", {
      bps,
      source: "quote",
      note: `live quote · ${q.routeType} · ${q.protocolPct}%`,
    });
    updateNodeData(nodeId, {
      feePack: next,
      lastQuote: {
        destHuman: q.destHuman,
        protocolPct: q.protocolPct,
        routeType: q.routeType,
        srcChain: inbound ? srcChain : LIBERTY_SRC_CHAIN_PULSE,
        dstChain: inbound ? LIBERTY_DST_CHAIN : dstChain,
        direction,
        at: Date.now(),
        amountInWei: q.srcAmount,
        destAmountWei: q.destAmount,
        venueId: "liberty",
        settle: q.settle ?? null,
      },
    });
  }, [
    address,
    amountHuman,
    data.feePack,
    direction,
    dstChain,
    nodeId,
    srcChain,
    updateNodeData,
  ]);

  const inbound = direction === "inbound";

  return (
    <div className="liberty-quote nodrag nowheel">
      <div className="swap-row">
        <label>
          Dir
          <select
            value={direction}
            onChange={(e) =>
              onDirection(e.target.value as LibertyQuoteDirection)
            }
          >
            <option value="inbound">In · → Pulse USDC</option>
            <option value="outbound">Out · Pulse USDC →</option>
          </select>
        </label>
        {inbound ? (
          <label>
            From
            <select
              value={srcChain}
              onChange={(e) => onSrcChain(Number(e.target.value))}
            >
              {LIBERTY_SRC_CHAINS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label>
            To
            <select
              value={dstChain}
              onChange={(e) => setDstChain(Number(e.target.value))}
            >
              {LIBERTY_OUTBOUND_DSTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} USDC
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          USDC in
          <input
            type="text"
            value={amountHuman}
            onChange={(e) => setAmountHuman(e.target.value)}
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
          {busy ? "…" : quoteWaitSec > 0 ? `wait ${quoteWaitSec}s` : "Quote"}
        </button>
      </div>
      {error ? <div className="status status-down">{error}</div> : null}
      {routerWarn ? <div className="hint warn">{routerWarn}</div> : null}
      {quote ? (
        <div className="quote-out" title={quote.to}>
          → {quote.destHuman} {quote.destSymbol} · fee {quote.protocolPct}% ·{" "}
          {quote.routeType}
          {!address ? (
            <span className="hint"> · fallback recipient (set Lab addr)</span>
          ) : null}
        </div>
      ) : data.lastQuote ? (
        <div className="quote-out quote-stale" title="Last saved quote">
          last · {data.lastQuote.destHuman} USDC · {data.lastQuote.protocolPct}% ·{" "}
          {data.lastQuote.routeType}
        </div>
      ) : null}
      <div className="hint">
        apis.libertyswap.finance · quote only · no broadcast
        {!inbound ? " · outbound USDC only · WETH hidden (API 400)" : ""}
      </div>
      <LibertySettleFold settle={quote?.settle ?? data.lastQuote?.settle} />
    </div>
  );
}