import { useCallback, useEffect, useMemo, useState } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { COAST_CST_KILL_IF } from "./chain/coast";
import { feeFaceFromLegs } from "./fees/feeFace";
import {
  COAST_MODULE,
  COAST_ORIGIN,
  defaultCoastNodeData,
  type CoastNodeData,
} from "./modules/coast";
import { CoastFeePanel } from "./ui/CoastFeePanel";
import { FeeFaceBadge } from "./ui/FeeFaceBadge";

export type { CoastNodeData } from "./modules/coast";

export type CoastFlowNode = Node<CoastNodeData, "coast">;

type Status = "checking" | "up" | "down";

export function CoastNode({ data, id }: NodeProps<CoastFlowNode>) {
  const origin = data.origin || COAST_ORIGIN;
  const [status, setStatus] = useState<Status>("checking");
  const feeFace = useMemo(
    () => feeFaceFromLegs(data.feePack?.legs),
    [data.feePack?.legs],
  );

  const recheck = useCallback(async () => {
    setStatus("checking");
    try {
      const r = await fetch("/bridge-probe?venue=coast", { method: "GET" });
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

  const statusLabel =
    status === "checking"
      ? "checking…"
      : status === "up"
        ? `reachable · ${origin.replace(/^https:\/\//, "")}`
        : "site unreachable (or blocked)";

  return (
    <div
      className={`react-flow__node-bridge react-flow__node-coast status-${status}`}
    >
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || COAST_MODULE.label}</div>
        <FeeFaceBadge face={feeFace && `Manual estimate · ${feeFace}`} title="Editable Coast fee pack" />
        <button type="button" className="nodrag" onClick={() => void recheck()}>
          Recheck
        </button>
      </div>
      <div className="meta">US bank transfer · PulseChain</div>
      <div className={`status status-${status}`}>{statusLabel}</div>
      <button type="button" className="nodrag primary" onClick={open}>
        Open 0xCoast
      </button>
      <details className="nodrag">
        <summary>Manual fee pack</summary>
        <CoastFeePanel nodeId={id} data={data} />
      </details>
      <div className="hint door-label">
        External door · check transfer availability and fees on Coast.
      </div>
      <div className="hint warn" title="kill_if until CST pinned">
        kill_if · {COAST_CST_KILL_IF}
      </div>
      <div className="hint">{data.law || COAST_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeCoastNode(position = { x: 40, y: 760 }): CoastFlowNode {
  return {
    id: COAST_MODULE.id,
    type: COAST_MODULE.type,
    position,
    data: defaultCoastNodeData(),
    deletable: true,
  };
}
