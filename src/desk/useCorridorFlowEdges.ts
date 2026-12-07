import { useMemo } from "react";
import { Position, type Edge, type Node } from "@xyflow/react";
import { corridorEdgeBpsLabel } from "./corridorEdgeLabels";
import { deskEdgeMarkerEnd, deskEdgeStrokeStyle } from "./deskEdgeDefaults";
import { edgeFlowSymbol } from "./moneyArrow";

const THIN_LABEL = {
  fontSize: 9,
  fill: "#8b93a7",
  fontWeight: 400,
};

const THIN_BG = {
  fill: "rgba(12, 14, 18, 0.72)",
  fillOpacity: 0.85,
};

function centerX(node: Node | undefined): number | null {
  if (!node) return null;
  const w = node.measured?.width ?? node.width ?? 0;
  return node.position.x + w / 2;
}

/** Dock on the side that faces the other card. Right→left when the target is to the right. */
function facingSides(source: Node | undefined, target: Node | undefined) {
  const sx = centerX(source);
  const tx = centerX(target);
  const targetIsRight = sx == null || tx == null || tx >= sx;
  if (targetIsRight) {
    return {
      sourceHandle: "out",
      targetHandle: "in",
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    };
  }
  return {
    sourceHandle: "out-left",
    targetHandle: "in-right",
    sourcePosition: Position.Left,
    targetPosition: Position.Right,
  };
}

/** hours-102 — coin/path labels hide before they smear; line stays */
const LABEL_MIN_ZOOM = 0.55;

/** Corridor bps edge labels — hidden far out; hide when multi-select. */
export function useCorridorFlowEdges(
  nodes: Node[],
  edges: Edge[],
  zoom: number,
  selectedNodeCount: number,
): Edge[] {
  const showCorridorLabels = zoom >= LABEL_MIN_ZOOM && selectedNodeCount <= 1;
  return useMemo(() => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    return edges.map((e): Edge => {
      const sides = facingSides(byId.get(e.source), byId.get(e.target));
      const routed: Edge = {
        ...e,
        ...sides,
        type: "smoothstep",
        /* hours-105 — hit area wide enough for the gold line */
        interactionWidth: 40,
        reconnectable: true,
        style: { ...deskEdgeStrokeStyle, ...(e.style as object | undefined) },
        markerEnd: e.markerEnd ?? deskEdgeMarkerEnd,
      };
      if (!showCorridorLabels && e.label) {
        const { label: _l, labelStyle: _ls, labelBgStyle: _lb, ...rest } =
          routed;
        return rest;
      }
      if (!showCorridorLabels) return routed;
      /* hours-107 — money coin OR path label, never both stacked */
      const coin = edgeFlowSymbol(e.data);
      const isMoney =
        typeof e.data === "object" &&
        e.data !== null &&
        (e.data as { money?: unknown }).money === true;
      const path = isMoney || coin ? null : corridorEdgeBpsLabel(e.id);
      const tag = coin ?? path;
      if (!tag) return routed;
      return {
        ...routed,
        label: tag,
        labelStyle: THIN_LABEL,
        labelBgStyle: THIN_BG,
        labelBgPadding: [2, 4] as [number, number],
        labelBgBorderRadius: 3,
      };
    });
  }, [nodes, edges, showCorridorLabels]);
}
