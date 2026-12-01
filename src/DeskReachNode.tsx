import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { DESK_REACH_MODULE } from "./modules/desk-reach";
import { DeskReachPanel } from "./ui/DeskReachPanel";

export type DeskReachNodeData = {
  label: string;
  law: string;
};

export type DeskReachFlowNode = Node<DeskReachNodeData, "desk-reach">;

export function DeskReachNode({ data }: NodeProps<DeskReachFlowNode>) {
  return (
    <div className="react-flow__node-desk-reach">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title">{data.label || DESK_REACH_MODULE.label}</div>
      <div className="meta">what’s reachable from this PC</div>
      <DeskReachPanel />
      <div className="hint">{data.law || DESK_REACH_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeDeskReachNode(
  position = { x: 40, y: 40 },
): DeskReachFlowNode {
  return {
    id: DESK_REACH_MODULE.id,
    type: DESK_REACH_MODULE.type,
    position,
    data: {
      label: DESK_REACH_MODULE.label,
      law: DESK_REACH_MODULE.law,
    },
    deletable: true,
  };
}
