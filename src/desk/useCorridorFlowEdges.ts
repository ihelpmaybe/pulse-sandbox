import { useMemo } from "react";
import type { Edge } from "@xyflow/react";
import { corridorEdgeBpsLabel } from "./corridorEdgeLabels";

const THIN_LABEL = {
  fontSize: 9,
  fill: "#8b93a7",
  fontWeight: 400,
};

const THIN_BG = {
  fill: "rgba(12, 14, 18, 0.72)",
  fillOpacity: 0.85,
};

/** Corridor bps edge labels — hidden below 0.55 zoom; hide when multi-select (WAVE-500 #128/#138). */
export function useCorridorFlowEdges(
  edges: Edge[],
  zoom: number,
  selectedNodeCount: number,
): Edge[] {
  const showCorridorLabels = zoom >= 0.55 && selectedNodeCount <= 1;
  return useMemo(() => {
    if (!showCorridorLabels) return edges;
    return edges.map((e): Edge => {
      const tag = corridorEdgeBpsLabel(e.id);
      if (!tag || e.label) return e;
      return {
        ...e,
        label: tag,
        labelStyle: THIN_LABEL,
        labelBgStyle: THIN_BG,
        labelBgPadding: [2, 4] as [number, number],
        labelBgBorderRadius: 3,
      };
    });
  }, [edges, showCorridorLabels]);
}