import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  ECOSYSTEM_STATS_MODULE,
  defaultEcosystemStatsNodeData,
  type EcosystemStatsNodeData,
} from "./modules/ecosystem-stats";
import { EcosystemStatsPanel } from "./ui/EcosystemStatsPanel";

export type EcosystemStatsFlowNode = Node<
  EcosystemStatsNodeData,
  "ecosystem-stats"
>;

export function EcosystemStatsNode({
  data,
}: NodeProps<EcosystemStatsFlowNode>) {
  return (
    <div className="react-flow__node-ecosystem-stats">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">
          {data.label || ECOSYSTEM_STATS_MODULE.label}
        </div>
      </div>
      <div className="meta">markets · TVL · core pairs</div>
      <EcosystemStatsPanel />
      <div className="hint">{data.law || ECOSYSTEM_STATS_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeEcosystemStatsNode(
  position = { x: 720, y: 200 },
): EcosystemStatsFlowNode {
  return {
    id: ECOSYSTEM_STATS_MODULE.id,
    type: "ecosystem-stats",
    position,
    data: defaultEcosystemStatsNodeData(),
    deletable: true,
  };
}
