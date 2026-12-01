import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  defaultRevokeNodeData,
  REVOKE_ID,
  REVOKE_MODULE,
  type RevokeNodeData,
} from "./modules/revoke";
import { RevokePanel } from "./ui/RevokePanel";

export type { RevokeNodeData } from "./modules/revoke";

export type RevokeFlowNode = Node<RevokeNodeData, "revoke">;

export function RevokeNode({ data, id }: NodeProps<RevokeFlowNode>) {
  return (
    <div>
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || REVOKE_MODULE.label}</div>
        <span className="meta">Pulse</span>
      </div>
      <RevokePanel nodeId={id} overrideAddress={data.overrideAddress ?? ""} />
      <div className="hint">{data.law || REVOKE_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeRevokeNode(position = { x: 640, y: 420 }): RevokeFlowNode {
  return {
    id: REVOKE_ID,
    type: "revoke",
    position,
    data: defaultRevokeNodeData(),
    style: { width: 340 },
    deletable: true,
  };
}
