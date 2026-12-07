import { useCallback } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  ECO_DOOR_MODULE,
  defaultEcoDoorData,
  type EcoDoorNodeData,
} from "./modules/ecoDoor";
import { ecoById } from "./modules/ecosystemCatalog";
import { realityBadgeTitle, realityForModule } from "./modules/reality";
import { FeeFaceBadge } from "./ui/FeeFaceBadge";

export type EcoDoorFlowNode = Node<EcoDoorNodeData, "eco-door">;

export function EcoDoorNode({ data }: NodeProps<EcoDoorFlowNode>) {
  const origin = data.origin || "";
  const item = ecoById(data.catalogId);
  const namesModule = item?.id === "plan-pns" ? item.moduleId : undefined;
  const namesGrade = namesModule && realityForModule(namesModule);
  const isCdpDoor = item?.id === "earn-vault369" || item?.id === "earn-incprinter";
  const label = ((namesModule || isCdpDoor) && item?.label) || data.label || ECO_DOOR_MODULE.label;
  const status = data.status === "dead" ? "dead" : item?.status ?? data.status;
  const catalogUrl = item?.url;
  const destinationMatches = Boolean(catalogUrl) && origin === catalogUrl;
  const canOpen = destinationMatches && status !== "dead";
  const fees: string[] = [];
  if (item?.spreadBps != null) fees.push(`${item.spreadBps / 100}% spread`);
  if (item?.fixedUsd != null) fees.push(`$${item.fixedUsd} fixed`);
  if (item?.withdrawalUsd != null) fees.push(`$${item.withdrawalUsd} withdrawal`);
  const feeFace = fees.length ? `Catalog estimate · ${fees.join(" · ")}` : null;
  const open = useCallback(() => {
    if (!canOpen || !catalogUrl) return;
    window.open(catalogUrl, "_blank", "noopener,noreferrer");
  }, [canOpen, catalogUrl]);

  return (
    <div
      className={`react-flow__node-trade venue-eco-door status-${status}`}
    >
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{label}</div>
        {isCdpDoor && <span className="eco-status-pill">CDP door</span>}
        {namesModule && namesGrade && (
          <span className="eco-status-pill" title={realityBadgeTitle(namesModule, namesGrade)}>
            {namesGrade}
          </span>
        )}
        <FeeFaceBadge face={feeFace} title={data.feeNote || "catalog fee note"} />
        <span className={`eco-status-pill eco-status-${status}`}>
          Catalog · {status}
        </span>
      </div>
      <button
        type="button"
        className="nodrag primary"
        onClick={open}
        disabled={!canOpen}
      >
        {status === "dead" ? "Do not use" : !origin ? "No public URL" :
          destinationMatches ? `Open ${label} in new tab` : "Destination missing from catalog or changed"}
      </button>
      <div className="meta">
        {isCdpDoor ? `View borrowing terms and fees on ${label}.` :
          `External door · ${data.feeNote || "See site for fees"}`}
      </div>
      {origin && (
        <div className="hint truncate" title={origin}>
          {origin.replace(/^https:\/\//, "")}
        </div>
      )}
      <div className="hint">{status === "dead" && item?.killIf ? item.killIf : data.law || ECO_DOOR_MODULE.law}</div>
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
