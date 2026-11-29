import { useCallback, useMemo } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  ECO_DOOR_MODULE,
  defaultEcoDoorData,
  type EcoDoorNodeData,
} from "./modules/ecoDoor";
import { ecoById } from "./modules/ecosystemCatalog";
import { FeeFaceBadge } from "./ui/FeeFaceBadge";

export type EcoDoorFlowNode = Node<EcoDoorNodeData, "eco-door">;

export function EcoDoorNode({ data }: NodeProps<EcoDoorFlowNode>) {
  const origin = data.origin || "";
  const item = ecoById(data.catalogId);
  const feeFace = useMemo(() => {
    if (item?.spreadBps != null) {
      const pct = item.spreadBps / 100;
      const pctLabel = Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(2)}%`;
      if (item.withdrawalUsd != null && item.withdrawalUsd > 0) {
        return `${pctLabel} · $${item.withdrawalUsd}`;
      }
      return pctLabel;
    }
    return data.feeNote?.split("·")[0]?.trim() || null;
  }, [data.feeNote, item?.spreadBps, item?.withdrawalUsd]);
  const open = useCallback(() => {
    if (!origin) return;
    window.open(origin, "_blank", "noopener,noreferrer");
  }, [origin]);

  return (
    <div
      className={`react-flow__node-trade venue-eco-door status-${data.status}`}
    >
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || ECO_DOOR_MODULE.label}</div>
        <FeeFaceBadge face={feeFace} title={data.feeNote || "catalog fee note"} />
        <span className={`eco-status-pill eco-status-${data.status}`}>
          {data.status}
        </span>
      </div>
      <div className="meta">
        {item?.group ?? "door"} · {data.feeNote || "fee pack"}
      </div>
      {origin ? (
        <div className="hint truncate" title={origin}>
          {origin.replace(/^https:\/\//, "")}
        </div>
      ) : (
        <div className="hint">no public URL</div>
      )}
      <div className="hint">{data.law || ECO_DOOR_MODULE.law}</div>
      <button
        type="button"
        className="nodrag primary"
        onClick={open}
        disabled={!origin || data.status === "dead"}
      >
        {data.status === "dead" ? "Do not use" : `Open ${data.label}`}
      </button>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeEcoDoorNode(
  catalogId: string,
  position = { x: 40, y: 80 },
): EcoDoorFlowNode {
  const data = defaultEcoDoorData(catalogId);
  return {
    id: `eco-${catalogId}`,
    type: ECO_DOOR_MODULE.type,
    position,
    data,
    deletable: true,
  };
}
