import { useCallback, useEffect, useMemo, useState } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { feeFaceFromLegs } from "./fees/feeFace";
import {
  PROVEX_FEE_DOCS,
  PROVEX_MODULE,
  PROVEX_ORIGIN,
  PROVEX_PRECLICK,
  PROVEX_PULSE_USDC,
  defaultProveXNodeData,
  provexRailById,
  type ProveXNodeData,
} from "./modules/provex";
import {
  realityForModule,
  subscribeReality,
  type RealityGrade,
} from "./modules/reality";
import { FeeFaceBadge } from "./ui/FeeFaceBadge";
import { ProveXFeePanel } from "./ui/ProveXFeePanel";
import { ProveXEscrowFold } from "./ui/ProveXEscrowFold";
import { ProveXOnChainFeePanel } from "./ui/ProveXOnChainFeePanel";
import { ProveXRailsPanel } from "./ui/ProveXRailsPanel";
import { useQuoteGate } from "./ui/useQuoteGate";

export type { ProveXNodeData } from "./modules/provex";

export type ProveXFlowNode = Node<ProveXNodeData, "provex">;

type Status = "checking" | "up" | "down";

export function ProveXNode({ data, id }: NodeProps<ProveXFlowNode>) {
  const origin = data.origin || PROVEX_ORIGIN;
  const [status, setStatus] = useState<Status>("checking");
  const feeFace = useMemo(() => {
    if (data.lastOnChainFee?.protocolBps != null) {
      return (
        data.lastOnChainFee.protocolPctLabel ||
        `${data.lastOnChainFee.protocolBps / 100}%`
      );
    }
    return feeFaceFromLegs(data.feePack?.legs);
  }, [data.feePack?.legs, data.lastOnChainFee]);
  const [grade, setGrade] = useState<RealityGrade>(() =>
    realityForModule(PROVEX_MODULE.id),
  );
  const quoteWaitSec = useQuoteGate("provex");

  useEffect(
    () =>
      subscribeReality(() => setGrade(realityForModule(PROVEX_MODULE.id))),
    [],
  );

  const recheck = useCallback(async () => {
    setStatus("checking");
    try {
      const r = await fetch("/bridge-probe?venue=provex", { method: "GET" });
      setStatus(r.ok ? "up" : "down");
    } catch {
      setStatus("down");
    }
  }, []);

  useEffect(() => {
    void recheck();
  }, [recheck]);

  const open = useCallback(() => {
    window.open(origin, "_blank", "noopener,noreferrer");
  }, [origin]);

  const openFees = useCallback(() => {
    window.open(PROVEX_FEE_DOCS, "_blank", "noopener,noreferrer");
  }, []);

  const statusLabel =
    status === "checking"
      ? "checking…"
      : status === "up"
        ? `reachable · ${origin.replace(/^https:\/\//, "")}`
        : "site unreachable (or blocked)";

  return (
    <div
      className={`react-flow__node-bridge venue-provex status-${status}`}
    >
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || PROVEX_MODULE.label}</div>
        <FeeFaceBadge face={feeFace} title={data.lastOnChainFee ? "Last on-chain buyer fee reading" : "Buyer fee from desk fee pack"} />
        <button
          type="button"
          className="nodrag"
          disabled={status === "checking" || quoteWaitSec > 0}
          title={
            quoteWaitSec > 0
              ? `Recheck · polite wait ${quoteWaitSec}s`
              : undefined
          }
          onClick={() => void recheck()}
        >
          {quoteWaitSec > 0 ? `Recheck (${quoteWaitSec}s)` : "Recheck"}
        </button>
      </div>
      <div className="meta">
        {grade === "live" ? "On-chain buyer fee reader · P2P via ProveX" : "door · P2P → Pulse USDC"}
        {provexRailById(data.activeRailId)
          ? ` · ${provexRailById(data.activeRailId)!.label}`
          : ""}
      </div>
      <div className="meta door-checklist" title={PROVEX_PRECLICK}>
        {PROVEX_PRECLICK}
      </div>
      <div
        className="hint truncate"
        title={PROVEX_PULSE_USDC}
      >
        Pulse USDC · {PROVEX_PULSE_USDC.slice(0, 6)}…{PROVEX_PULSE_USDC.slice(-4)}
      </div>
      <div
        className={`status status-${status} truncate`}
        title={statusLabel}
      >
        {status === "checking"
          ? "checking…"
          : status === "up"
            ? "reachable · provex.com"
            : "unreachable"}
        {grade === "live" ? " · live" : " · door"}
      </div>
      <div className="door-actions">
        <button type="button" className="nodrag primary" onClick={open}>
          Open ProveX
        </button>
        <button type="button" className="nodrag" onClick={openFees}>
          Fee docs
        </button>
      </div>
      <ProveXRailsPanel nodeId={id} data={data} />
      <ProveXOnChainFeePanel nodeId={id} data={data} />
      <ProveXFeePanel nodeId={id} data={data} />
      <ProveXEscrowFold />
      <div className="hint">{data.law || PROVEX_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeProveXNode(
  position = { x: 40, y: 520 },
): ProveXFlowNode {
  return {
    id: PROVEX_MODULE.id,
    type: PROVEX_MODULE.type,
    position,
    data: defaultProveXNodeData(),
    deletable: true,
  };
}
