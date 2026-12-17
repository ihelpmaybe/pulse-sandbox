/**
 * One-shot add → tidy lanes → wire corridor edges.
 * Avoids Suggest batch race (N setNodes with no lines / pile).
 */
import type { Edge, Node } from "@xyflow/react";
import { mergeCorridorEdges } from "../fees/corridorEdges";
import { MODULE_REGISTRY } from "../modules/registry";
import { placeNearDeskAnchor } from "./placeNearFlow";
import { tidyDeskNodes } from "./tidyDeskLayout";

export function applyDeskModules(
  nodes: Node[],
  edges: Edge[],
  moduleIds: string[],
): { nodes: Node[]; edges: Edge[]; addedIds: string[] } {
  let next = nodes;
  const existingIds = new Set(next.map((n) => n.id));
  const addedIds: string[] = [];
  let dropIndex = next.length;

  for (const modId of moduleIds) {
    const mod = MODULE_REGISTRY.find((m) => m.id === modId);
    if (!mod) continue;
    const reqs = mod.requires ?? [];
    for (let i = 0; i < reqs.length; i += 1) {
      const depId = reqs[i]!;
      if (existingIds.has(depId)) continue;
      const dep = MODULE_REGISTRY.find((m) => m.id === depId);
      if (!dep) continue;
      dropIndex += 1;
      existingIds.add(depId);
      next = [
        ...next,
        dep.make(placeNearDeskAnchor(next, dropIndex)),
      ];
      addedIds.push(depId);
    }
    if (existingIds.has(mod.id)) continue;
    dropIndex += 1;
    existingIds.add(mod.id);
    next = [...next, mod.make(placeNearDeskAnchor(next, dropIndex))];
    addedIds.push(mod.id);
  }

  next = tidyDeskNodes(next);
  const onDesk = new Set(next.map((n) => n.id));
  const nextEdges = mergeCorridorEdges(edges, onDesk);
  return { nodes: next, edges: nextEdges, addedIds };
}

/** Re-lane + re-wire whatever is already on the desk. */
export function tidyAndWireDesk(
  nodes: Node[],
  edges: Edge[],
): { nodes: Node[]; edges: Edge[] } {
  const tidied = tidyDeskNodes(nodes);
  const onDesk = new Set(tidied.map((n) => n.id));
  return { nodes: tidied, edges: mergeCorridorEdges(edges, onDesk) };
}
