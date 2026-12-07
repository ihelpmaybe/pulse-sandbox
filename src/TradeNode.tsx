import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import {
  tradeModuleId,
  tradeVenue,
  type TradeLastQuote,
  type TradeVenue,
} from "./modules/trade";
import { quoteNineMmV2Only, parseAmount, tradeableCoins } from "./chain/nineMm";
import { useDesk } from "./desk/DeskContext";
import { PulseXTradePanel } from "./ui/PulseXTradePanel";
import { PiteasQuotePanel } from "./ui/PiteasQuotePanel";
import { NineMmQuotePanel } from "./ui/NineMmQuotePanel";
import { DEX_POOL_FEE_FACE } from "./fees/feeFace";
import { FeeFaceBadge } from "./ui/FeeFaceBadge";
import { formatAgeLabel, useQuoteGate } from "./ui/useQuoteGate";

export type TradeNodeData = {
  label: string;
  law: string;
  venueId: TradeVenue["id"];
  role: string;
  origin: string;
  lastQuote?: TradeLastQuote | null;
};

export type TradeFlowNode = Node<TradeNodeData, "trade">;

type Status = "checking" | "up" | "down";

export function TradeNode({ data, id }: NodeProps<TradeFlowNode>) {
  const { rpcUrl } = useDesk();
  const { updateNodeData } = useReactFlow();
  const venue = useMemo(() => tradeVenue(data.venueId), [data.venueId]);
  const [status, setStatus] = useState<Status>("checking");
  const [probeNote, setProbeNote] = useState<string | null>(null);
  const [, setAgeTick] = useState(0);
  const isPulseX = venue.id === "pulsex";
  const isPiteas = venue.id === "piteas";
  const isNineMm = venue.id === "9mm";
  const inModule = isPulseX || isPiteas || isNineMm;
  const quoteWaitSec = useQuoteGate(inModule ? venue.id : "pulsex");
  const [foreignClearFlash, setForeignClearFlash] = useState(false);

  // Venue switch / foreign stamp → clear lastQuote
  useEffect(() => {
    const lq = data.lastQuote;
    if (!lq?.venueId) return;
    if (lq.venueId === data.venueId) return;
    updateNodeData(id, { lastQuote: null });
    setForeignClearFlash(true);
    const t = window.setTimeout(() => setForeignClearFlash(false), 1500);
    return () => window.clearTimeout(t);
  }, [data.lastQuote, data.venueId, id, updateNodeData]);

  useEffect(() => {
    if (!inModule || !data.lastQuote?.at) return;
    const t = window.setInterval(() => setAgeTick((n) => n + 1), 5_000);
    return () => window.clearInterval(t);
  }, [inModule, data.lastQuote?.at]);

  const recheck = useCallback(async () => {
    setStatus("checking");
    if (isNineMm) {
      if (!rpcUrl) {
        setStatus("down");
        return;
      }
      try {
        const coins = tradeableCoins();
        const pls = coins.find((c) => c.id === "pls") ?? coins[0];
        const hex = coins.find((c) => c.id === "hex") ?? coins[1];
        if (!pls || !hex) {
          setStatus("down");
          return;
        }
        const amountIn = parseAmount("1", pls.decimals);
        if (amountIn === null || amountIn <= 0n) {
          setStatus("down");
          return;
        }
        const q = await quoteNineMmV2Only(rpcUrl, pls, hex, amountIn);
        setProbeNote(q.ok ? null : q.error);
        setStatus(q.ok ? "up" : "down");
      } catch {
        setStatus("down");
      }
      return;
    }
    try {
      const r = await fetch(
        `/trade-probe?venue=${encodeURIComponent(venue.id)}`,
        { method: "GET" },
      );
      setStatus(r.ok ? "up" : "down");
    } catch {
      setStatus("down");
    }
  }, [isNineMm, rpcUrl, venue.id]);

  useEffect(() => {
    void recheck();
  }, [recheck]);

  const open = useCallback(() => {
    window.open(venue.origin, "_blank", "noopener,noreferrer");
  }, [venue.origin]);

  const quoteAge =
    inModule && data.lastQuote?.at
      ? formatAgeLabel(data.lastQuote.at)
      : null;

  const statusLabel =
    status === "checking"
      ? "checking…"
      : status === "up"
        ? isPulseX
          ? quoteAge
            ? `router live · last quote ${quoteAge}`
            : "router live · quote/swap in-module"
          : isPiteas
            ? quoteAge
              ? `aggregator live · last quote ${quoteAge}`
              : "aggregator live · quote in-module"
            : isNineMm
              ? quoteAge
                ? `on-chain quoter live · last quote ${quoteAge}`
                : "on-chain quoter live · Fee Map reads lastQuote"
              : `reachable · ${venue.origin.replace(/^https:\/\//, "")}`
        : inModule
          ? probeNote || "quoter missed — Recheck"
          : "site unreachable (or blocked)";

  return (
    <div
      className={`react-flow__node-trade status-${status} venue-${venue.id}${
        inModule ? " trade-live" : ""
      }`}
    >
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || venue.label}</div>
        <FeeFaceBadge
          face={inModule ? DEX_POOL_FEE_FACE : null}
          title="Pool fee planning · quote still stamps live out"
        />
        <button
          type="button"
          className="nodrag"
          disabled={inModule && quoteWaitSec > 0}
          onClick={() => void recheck()}
          title={
            inModule && quoteWaitSec > 0
              ? `gateQuote cool-down · ${quoteWaitSec}s`
              : quoteAge
                ? `Recheck · last quote ${quoteAge}`
                : "Recheck"
          }
        >
          {inModule && quoteWaitSec > 0
            ? `Pacing · ${quoteWaitSec}s`
            : "Recheck"}
          {quoteAge && !(inModule && quoteWaitSec > 0)
            ? ` · ${quoteAge}`
            : ""}
        </button>
      </div>
      <div className="meta">{data.role || venue.role}</div>
      {foreignClearFlash ? (
        <div className="hint addr-live" role="status">
          cleared foreign quote
        </div>
      ) : null}
      <div className={`status status-${status}`}>{statusLabel}</div>

      {isPulseX ? (
        <PulseXTradePanel nodeId={id} />
      ) : isPiteas ? (
        <PiteasQuotePanel nodeId={id} />
      ) : isNineMm ? (
        <NineMmQuotePanel nodeId={id} lastQuote={data.lastQuote} />
      ) : (
        <>
          <div className="hint door-label">door · fee pack manual · not in-module</div>
          <div className="hint">{data.law || venue.law}</div>
          <button type="button" className="nodrag primary" onClick={open}>
            Open {venue.label}
          </button>
        </>
      )}

      <details className="nodrag trade-external">
        <summary>Optional · open their site</summary>
        <button type="button" className="nodrag ghost-link" onClick={open}>
          {isPulseX
            ? "app.pulsex.com (V2)"
            : isPiteas
              ? "app.piteas.io"
              : isNineMm
                ? "9mm.pro"
                : venue.origin.replace(/^https:\/\//, "")}
        </button>
        {isPulseX ? (
          <button
            type="button"
            className="nodrag ghost-link"
            onClick={() =>
              window.open("https://v1.pulsex.com", "_blank", "noopener,noreferrer")
            }
            title="External V1 pools — never the desk Router02 path"
          >
            v1.pulsex.com (V1 · not this router)
          </button>
        ) : null}
      </details>

      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

function makeTradeVenueNode(
  venueId: TradeVenue["id"],
  position: { x: number; y: number },
): TradeFlowNode {
  const venue = tradeVenue(venueId);
  return {
    id: tradeModuleId(venueId),
    type: "trade",
    position,
    data: {
      label: venue.label,
      law: venue.law,
      venueId: venue.id,
      role: venue.role,
      origin: venue.origin,
    },
    deletable: true,
  };
}

export function makePulseXNode(position = { x: 1120, y: 80 }): TradeFlowNode {
  return makeTradeVenueNode("pulsex", position);
}

export function makeNineMmNode(position = { x: 1120, y: 200 }): TradeFlowNode {
  return makeTradeVenueNode("9mm", position);
}

export function makePiteasNode(position = { x: 1120, y: 320 }): TradeFlowNode {
  return makeTradeVenueNode("piteas", position);
}

/** @deprecated Prefer makePulseXNode / makeNineMmNode / makePiteasNode */
export function makeTradeNode(position = { x: 1120, y: 80 }): TradeFlowNode {
  return makePulseXNode(position);
}
