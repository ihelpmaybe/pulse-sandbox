import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { LIQUID_LOANS_MODULE } from "./modules/liquidLoans";
import { LiquidLoansPanel } from "./ui/LiquidLoansPanel";

export type LiquidLoansNodeData = {
  label: string;
  law: string;
};

export type LiquidLoansFlowNode = Node<LiquidLoansNodeData, "liquid-loans">;

export function LiquidLoansNode({ data }: NodeProps<LiquidLoansFlowNode>) {
  return (
    <div className="react-flow__node-trade trade-live">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || LIQUID_LOANS_MODULE.label}</div>
      </div>
      <div className="meta">PLS vault · USDL · clear-sign</div>
      <LiquidLoansPanel />
      <div className="hint">{data.law || LIQUID_LOANS_MODULE.notes}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeLiquidLoansNode(
  position = { x: 900, y: 520 },
): LiquidLoansFlowNode {
  return {
    id: LIQUID_LOANS_MODULE.id,
    type: "liquid-loans",
    position,
    data: {
      label: LIQUID_LOANS_MODULE.label,
      law: LIQUID_LOANS_MODULE.notes,
    },
    deletable: true,
  };
}
