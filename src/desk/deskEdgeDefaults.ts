import type { DefaultEdgeOptions, Edge } from "@xyflow/react";

/** Matches ReactFlow `minZoom` on DeskAppShell — fitView must be able to zoom this far. */
export const DESK_MIN_ZOOM = 0.12;

export const DESK_EDGE_GOLD = "#e0b84a";

export const deskEdgeMarkerEnd = {
  type: "arrowclosed" as const,
  color: DESK_EDGE_GOLD,
  width: 18,
  height: 18,
};

export const deskEdgeStrokeStyle = {
  stroke: DESK_EDGE_GOLD,
  strokeWidth: 3,
};

/** Default for ReactFlow + corridor auto-wires (static gold arrowclosed). */
export const deskDefaultEdgeOptions: DefaultEdgeOptions = {
  type: "smoothstep",
  animated: false,
  interactionWidth: 40,
  style: deskEdgeStrokeStyle,
  markerEnd: deskEdgeMarkerEnd,
};

export function deskCorridorEdgeFields(): Pick<
  Edge,
  "type" | "animated" | "style" | "markerEnd" | "interactionWidth"
> {
  return {
    type: "smoothstep",
    animated: false,
    interactionWidth: 40,
    style: { ...deskEdgeStrokeStyle },
    markerEnd: { ...deskEdgeMarkerEnd },
  };
}

/** Hand connections — dashed motion, same gold arrow head as corridor at min zoom. */
export function deskHandEdgeFields(): Pick<
  Edge,
  "animated" | "style" | "markerEnd"
> {
  return {
    animated: true,
    style: { ...deskEdgeStrokeStyle },
    markerEnd: { ...deskEdgeMarkerEnd },
  };
}

/** Blockscout money arrows — animated toggle, explicit marker (not defaultEdgeOptions-only). */
export function deskMoneyEdgeFields(): Pick<
  Edge,
  "animated" | "style" | "markerEnd" | "data"
> {
  return {
    animated: true,
    style: { ...deskEdgeStrokeStyle },
    markerEnd: { ...deskEdgeMarkerEnd },
    data: { money: true },
  };
}