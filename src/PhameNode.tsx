import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { PHAME_MODULE } from "./modules/phame";
import { PhamePerpFold } from "./ui/PhamePerpFold";

export type PhameNodeData = { label: string; law: string };
export type PhameFlowNode = Node<PhameNodeData, "phame">;

export function PhameNode({ data }: NodeProps<PhameFlowNode>) {
  return (
    <div className="react-flow__node-trade trade-live">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || PHAME_MODULE.label}</div>
        <a
          className="hint nodrag"
          href={PHAME_MODULE.url}
          target="_blank"
          rel="noreferrer"
        >
          site
        </a>
      </div>
      <div className="meta">PositionRouter · perp clear-sign</div>
      <PhamePerpFold />
      <div className="hint">{data.law || PHAME_MODULE.notes}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makePhameNode(position = { x: 1080, y: 520 }): PhameFlowNode {
  return {
    id: PHAME_MODULE.id,
    type: "phame",
    position,
    data: { label: PHAME_MODULE.label, law: PHAME_MODULE.notes },
    deletable: true,
  };
}