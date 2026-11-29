import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { HEDRON_MODULE } from "./modules/hedron";
import { HedronPanel } from "./ui/HedronPanel";

export type HedronNodeData = {
  label: string;
  law: string;
};

export type HedronFlowNode = Node<HedronNodeData, "hedron">;

export function HedronNode({ data }: NodeProps<HedronFlowNode>) {
  return (
    <div className="react-flow__node-trade trade-live">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || HEDRON_MODULE.label}</div>
      </div>
      <div className="meta">HSI · HDRN · clear-sign</div>
      <HedronPanel />
      <div className="hint">{data.law || HEDRON_MODULE.notes}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeHedronNode(position = { x: 900, y: 720 }): HedronFlowNode {
  return {
    id: HEDRON_MODULE.id,
    type: "hedron",
    position,
    data: {
      label: HEDRON_MODULE.label,
      law: HEDRON_MODULE.notes,
    },
    deletable: true,
  };
}