import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  ROUTE_WALK_ID,
  ROUTE_WALK_MODULE,
  defaultRouteWalkNodeData,
  type RouteWalkNodeData,
} from "./modules/route-walk";
import { RouteWalkPoster } from "./ui/RouteWalkPoster";

export type { RouteWalkNodeData };

export type RouteWalkFlowNode = Node<RouteWalkNodeData, "route-walk">;

export function RouteWalkNode({ data }: NodeProps<RouteWalkFlowNode>) {
  return (
    <div className="react-flow__node-route-walk">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row route-walk-head">
        <div className="title">{data.label || ROUTE_WALK_MODULE.label}</div>
        <span className="meta">poster · screenshot this</span>
      </div>
      <RouteWalkPoster />
      <div className="hint">{data.law || ROUTE_WALK_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeRouteWalkNode(
  position = { x: 120, y: 40 },
): RouteWalkFlowNode {
  return {
    id: ROUTE_WALK_ID,
    type: "route-walk",
    position,
    data: defaultRouteWalkNodeData(),
    deletable: true,
    style: { width: 1280, zIndex: 5 },
  };
}
