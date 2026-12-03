import { useCallback } from "react";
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
  const label = data.label || ECO_DOOR_MODULE.label;
  const item = ecoById(data.catalogId);
  const fees: string[] = [];
  if (item?.spreadBps != null) fees.push(`${item.spreadBps / 100}% spread`);
  if (item?.fixedUsd != null) fees.push(`$${item.fixedUsd} fixed`);
  if (item?.withdrawalUsd != null) fees.push(`$${item.withdrawalUsd} withdrawal`);
  const feeFace = fees.length ? `Catalog estimate · ${fees.join(" · ")}` : null;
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
        <div className="title">{label}</div>
        <FeeFaceBadge face={feeFace} title={data.feeNote || "catalog fee note"} />
        <span className={`eco-status-pill eco-status-${data.status}`}>
          Catalog · {data.status}
        </span>
      </div>
      <button
        type="button"
        className="nodrag primary"
        onClick={open}
        disabled={!origin || data.status === "dead"}
      >
        {data.status === "dead" ? "Do not use" : origin ? `Open ${label}` : "No public URL"}
      </button>
      <div className="meta">
        External door · {data.feeNote || "See site for fees"}
      </div>
      {origin && (
        <div className="hint truncate" title={origin}>
          {origin.replace(/^https:\/\//, "")}
        </div>
      )}
      <div className="hint">{data.law || ECO_DOOR_MODULE.law}</div>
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
