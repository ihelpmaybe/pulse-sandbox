/**
 * Drop Pulse Portfolio beside Wallet Watch and wire a hand edge.
 */
import type { Edge, Node } from "@xyflow/react";
import {
  DEFAULT_PORTFOLIO_VENUE,
  PULSE_PORTFOLIO,
} from "../modules/portfolio";

export function ensurePortfolioBesideWatch(
  nodes: Node[],
  edges: Edge[],
  watchNodeId: string,
): { nodes: Node[]; edges: Edge[] } {
  if (nodes.some((n) => n.id === PULSE_PORTFOLIO.id)) {
    return { nodes, edges };
  }
  const watch = nodes.find((n) => n.id === watchNodeId);
  const pos = watch?.position ?? { x: 40, y: 320 };
  const nextNodes: Node[] = [
    ...nodes,
    {
      id: PULSE_PORTFOLIO.id,
      type: PULSE_PORTFOLIO.type,
      position: { x: pos.x + 340, y: pos.y },
      data: {
        label: PULSE_PORTFOLIO.label,
        law: PULSE_PORTFOLIO.law,
        venueId: DEFAULT_PORTFOLIO_VENUE.id,
      },
      deletable: true,
    },
  ];
  if (edges.some((e) => e.id === "e-watch-portfolio")) {
    return { nodes: nextNodes, edges };
  }
  return {
    nodes: nextNodes,
    edges: [
      ...edges,
      {
        id: "e-watch-portfolio",
        source: watchNodeId,
        target: PULSE_PORTFOLIO.id,
        sourceHandle: "out",
        targetHandle: "in",
        animated: true,
      },
    ],
  };
}
