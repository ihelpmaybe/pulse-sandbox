import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { DEX_POOL_FEE_FACE } from "./fees/feeFace";
import { PULSEX_LP_MODULE } from "./modules/pulsex-lp";
import { FeeFaceBadge } from "./ui/FeeFaceBadge";
import { PulseXLpPanel } from "./ui/PulseXLpPanel";

export type PulseXLpNodeData = {
  label: string;
  law: string;
};

export type PulseXLpFlowNode = Node<PulseXLpNodeData, "pulsex-lp">;

export function PulseXLpNode({ data }: NodeProps<PulseXLpFlowNode>) {
  return (
    <div className="react-flow__node-trade trade-live">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || PULSEX_LP_MODULE.label}</div>
        <FeeFaceBadge face={DEX_POOL_FEE_FACE} title="LP pool fee planning" />
      </div>
      <div className="meta">PulseX V2 · liquidity · not V1</div>
      <PulseXLpPanel />
      <div className="hint">{data.law || PULSEX_LP_MODULE.notes}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makePulseXLpNode(
  position = { x: 1120, y: 440 },
): PulseXLpFlowNode {
  return {
    id: PULSEX_LP_MODULE.id,
    type: "pulsex-lp",
    position,
    data: {
      label: PULSEX_LP_MODULE.label,
      law: PULSEX_LP_MODULE.notes,
    },
    deletable: true,
  };
}