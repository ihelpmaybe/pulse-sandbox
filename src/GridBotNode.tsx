import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  defaultGridBotNodeData,
  GRID_BOT_ID,
  GRID_BOT_MODULE,
  type GridBotNodeData,
} from "./modules/grid-bot";
import { GridBotPanel } from "./ui/GridBotPanel";

export type { GridBotNodeData } from "./modules/grid-bot";

export type GridBotFlowNode = Node<GridBotNodeData, "grid-bot">;

export function GridBotNode({ data }: NodeProps<GridBotFlowNode>) {
  return (
    <div>
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || GRID_BOT_MODULE.label}</div>
      </div>
      <p className="meta">{data.law || GRID_BOT_MODULE.law}</p>
      <GridBotPanel />
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeGridBotNode(
  position = { x: 900, y: 360 },
): GridBotFlowNode {
  return {
    id: GRID_BOT_ID,
    type: "grid-bot",
    position,
    data: defaultGridBotNodeData(),
    style: { width: 280 },
    deletable: true,
  };
}
