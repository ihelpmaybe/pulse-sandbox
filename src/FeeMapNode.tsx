import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  FEE_MAP_MODULE,
  defaultFeeMapNodeData,
  type FeeMapNodeDataShape,
} from "./modules/fee-map";
import { FeeMapPanel } from "./ui/FeeMapPanel";

export type FeeMapNodeData = FeeMapNodeDataShape;

export type FeeMapFlowNode = Node<FeeMapNodeData, "fee-map">;

export function FeeMapNode({ data, id }: NodeProps<FeeMapFlowNode>) {
  const corridor = data.corridor ?? defaultFeeMapNodeData().corridor;

  return (
    <div className="react-flow__node-trade trade-live">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || FEE_MAP_MODULE.label}</div>
      </div>
      <div className="meta">Pull fees from desk modules, edit each hop, then recalculate the route.</div>
      <FeeMapPanel nodeId={id} corridor={corridor} />
      <div className="hint">{data.law || FEE_MAP_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeFeeMapNode(
  position = { x: 900, y: 560 },
): FeeMapFlowNode {
  return {
    id: FEE_MAP_MODULE.id,
    type: "fee-map",
    position,
    data: defaultFeeMapNodeData(),
    deletable: true,
  };
}
