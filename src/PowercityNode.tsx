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
        <a
          className="nodrag"
          href={POWERCITY_MODULE.doorEarn}
          target="_blank"
          rel="noreferrer"
          title="Open EARN site"
        >
          EARN
        </a>
        <a
          className="nodrag"
          href={POWERCITY_MODULE.doorFlex}
          target="_blank"
          rel="noreferrer"
          title="Open FLEX site"
        >
          FLEX
        </a>
      </div>
      <div className="meta">trove · SP · liquidate · desk clear-sign</div>
      <PowercityCdpPanel />
      <div className="hint law">{data.law || POWERCITY_MODULE.law}</div>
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
      law: POWERCITY_MODULE.law,
    },
    deletable: true,
  };
}