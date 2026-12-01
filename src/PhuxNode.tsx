import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { PHUX_MODULE } from "./modules/phux";
import { PhuxVaultFold } from "./ui/PhuxVaultFold";

export type PhuxNodeData = { label: string; law: string };
export type PhuxFlowNode = Node<PhuxNodeData, "phux">;

export function PhuxNode({ data }: NodeProps<PhuxFlowNode>) {
  return (
    <div className="react-flow__node-trade trade-live">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || PHUX_MODULE.label}</div>
        <a
          className="hint nodrag"
          href="https://phux.io"
          target="_blank"
          rel="noreferrer"
        >
          site
        </a>
      </div>
      <div className="meta">Balancer vault · swap/join/exit</div>
      <PhuxVaultFold />
      <div className="hint">{data.law || PHUX_MODULE.notes}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makePhuxNode(position = { x: 880, y: 520 }): PhuxFlowNode {
  return {
    id: PHUX_MODULE.id,
    type: "phux",
    position,
    data: { label: PHUX_MODULE.label, law: PHUX_MODULE.notes },
    deletable: true,
  };
}