import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { PHIAT_MODULE } from "./modules/phiat";
import { PhiatPanel } from "./ui/PhiatPanel";

export type PhiatNodeData = { label: string; law: string };
export type PhiatFlowNode = Node<PhiatNodeData, "phiat">;

export function PhiatNode({ data }: NodeProps<PhiatFlowNode>) {
  return (
    <div className="react-flow__node-trade trade-live">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || PHIAT_MODULE.label}</div>
      </div>
      <div className="meta">supply / borrow · clear-sign</div>
      <PhiatPanel />
      <div className="hint law">{data.law || PHIAT_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makePhiatNode(position = { x: 900, y: 680 }): PhiatFlowNode {
  return {
    id: PHIAT_MODULE.id,
    type: "phiat",
    position,
    data: { label: PHIAT_MODULE.label, law: PHIAT_MODULE.law },
    deletable: true,
  };
}
