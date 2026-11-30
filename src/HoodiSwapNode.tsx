import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  defaultHoodiSwapNodeData,
  HOODI_SWAP_ID,
  HOODI_SWAP_MODULE,
  type HoodiSwapNodeData,
} from "./modules/hoodi-swap";
import { HoodiSwapPanel } from "./ui/HoodiSwapPanel";

export type { HoodiSwapNodeData } from "./modules/hoodi-swap";

export type HoodiSwapFlowNode = Node<HoodiSwapNodeData, "hoodi-swap">;

export function HoodiSwapNode({ data }: NodeProps<HoodiSwapFlowNode>) {
  return (
    <div>
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || HOODI_SWAP_MODULE.label}</div>
      </div>
      <HoodiSwapPanel />
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeHoodiSwapNode(
  position = { x: 520, y: 280 },
): HoodiSwapFlowNode {
  return {
    id: HOODI_SWAP_ID,
    type: "hoodi-swap",
    position,
    data: defaultHoodiSwapNodeData(),
    style: { width: 300 },
    deletable: true,
  };
}
