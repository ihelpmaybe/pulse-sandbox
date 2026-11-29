import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";

export type PcNodeData = {
  label: string;
  role: string;
};

export type PcFlowNode = Node<PcNodeData, "pc">;

export function PcNode({ data }: NodeProps<PcFlowNode>) {
  const platform =
    typeof navigator !== "undefined" ? navigator.platform || "local" : "local";

  return (
    <div className="react-flow__node-pc">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title">{data.label}</div>
      <div className="meta">{data.role}</div>
      <div className="hint">local only · no telemetry</div>
      <div className="hint truncate">{platform}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makePcNode(position = { x: 820, y: 140 }): PcFlowNode {
  return {
    id: "pc-local",
    type: "pc",
    position,
    data: {
      label: "This PC",
      role: "operator machine",
    },
    deletable: false,
  };
}
