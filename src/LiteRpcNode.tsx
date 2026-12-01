import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  LITE_RPC_MODULE,
  LITE_RPC_NODE_ID,
  defaultLiteRpcNodeData,
  type LiteRpcNodeData,
} from "./modules/lite-rpc";
import { LiteRpcPanel } from "./ui/LiteRpcPanel";

export type { LiteRpcNodeData };

export type LiteRpcFlowNode = Node<LiteRpcNodeData, "lite-rpc">;

export function LiteRpcNode({ data, id }: NodeProps<LiteRpcFlowNode>) {
  const mode = data.mode ?? null;
  const face =
    mode === "local"
      ? "mode · local :8545"
      : mode === "hosted"
        ? "mode · shared Pi"
        : "mini · own box";
  return (
    <div className="react-flow__node-lite-rpc">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || LITE_RPC_MODULE.label}</div>
        <span className="meta">{face}</span>
      </div>
      <div className="meta">noted stack · not a public RPC peer</div>
      <LiteRpcPanel nodeId={id} mode={mode} />
      <div className="hint">{data.law || LITE_RPC_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeLiteRpcNode(
  position = { x: 400, y: 80 },
): LiteRpcFlowNode {
  return {
    id: LITE_RPC_NODE_ID,
    type: "lite-rpc",
    position,
    data: defaultLiteRpcNodeData(),
    deletable: true,
  };
}
