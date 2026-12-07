import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  RESEARCH_MODULE,
  type ResearchNodeData,
} from "./modules/research";
import { ResearchPanel } from "./ui/ResearchPanel";

export type { ResearchNodeData } from "./modules/research";

export type ResearchFlowNode = Node<ResearchNodeData, "research">;

export function ResearchNode({ data }: NodeProps<ResearchFlowNode>) {
  return (
    <div className="react-flow__node-research">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title">{data.label || RESEARCH_MODULE.label}</div>
      <div className="meta">local worker tables · loopback only</div>
      <ResearchPanel />
      <div className="hint">{data.law || RESEARCH_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeResearchNode(
  position = { x: 40, y: 200 },
): ResearchFlowNode {
  return {
    id: RESEARCH_MODULE.id,
    type: RESEARCH_MODULE.type,
    position,
    data: {
      label: RESEARCH_MODULE.label,
      law: RESEARCH_MODULE.law,
    },
    deletable: true,
  };
}
