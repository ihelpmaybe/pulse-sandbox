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
  if (!node || !Number.isFinite(node.position.x)) return null;
  const rawW = node.measured?.width ?? node.width ?? 0;
  const w = Number.isFinite(rawW) ? rawW : 0;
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

/** Hide coin/path labels when zoomed far out so text stays legible; keep edges visible. */
export const LABEL_MIN_ZOOM = 0.55;

/** Corridor bps edge labels — hidden far out; hide when multi-select. */
export function useCorridorFlowEdges(
  nodes: Node[],
  edges: Edge[],
  zoomShowsLabels: boolean,
  selectedNodeCount: number,
): Edge[] {
  const showCorridorLabels = zoomShowsLabels && selectedNodeCount <= 1;
  return useMemo(() => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    return edges.map((e): Edge => {
      const sides = facingSides(byId.get(e.source), byId.get(e.target));
      const extraStyle =
        typeof e.style === "object" && e.style !== null ? e.style : undefined;
      const routed: Edge = {
        ...e,
        ...sides,
        type: "smoothstep",
        /* Wide hit area so the gold edge stays easy to grab. */
        interactionWidth: 40,
        reconnectable: true,
        style: { ...deskEdgeStrokeStyle, ...extraStyle },
        markerEnd: e.markerEnd ?? deskEdgeMarkerEnd,
      };
      if (!showCorridorLabels && e.label !== undefined) {
        const {
          label: _l,
          labelStyle: _ls,
          labelBgStyle: _lb,
          labelBgPadding: _lp,
          labelBgBorderRadius: _lr,
          ...rest
        } = routed;
        return rest;
      }
      if (!showCorridorLabels) return routed;
      /* Show either a token flow symbol or a path label, never both stacked. */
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
