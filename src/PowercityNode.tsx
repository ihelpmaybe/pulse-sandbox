import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { POWERCITY_MODULE } from "./modules/powercity";
import { PowercityCdpPanel } from "./ui/PowercityCdpPanel";

export type PowercityNodeData = { label: string; law: string };
export type PowercityFlowNode = Node<PowercityNodeData, "powercity">;

export function PowercityNode({ data }: NodeProps<PowercityFlowNode>) {
  return (
    <div className="react-flow__node-trade trade-live">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || POWERCITY_MODULE.label}</div>
      </div>
      <div className="meta">EARN · FLEX · trove · SP · liquidate</div>
      <PowercityCdpPanel />
      <div className="hint">{data.law || POWERCITY_MODULE.notes}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makePowercityNode(
  position = { x: 720, y: 820 },
): PowercityFlowNode {
  return {
    id: POWERCITY_MODULE.id,
    type: "powercity",
    position,
    data: {
      label: POWERCITY_MODULE.label,
      law: POWERCITY_MODULE.notes,
    },
    deletable: true,
  };
}