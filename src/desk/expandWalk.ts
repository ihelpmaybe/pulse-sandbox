import { MarkerType, type Edge, type Node } from "@xyflow/react";
import type { RouteWalkStep } from "../modules/route-walk";
import type { ModuleDef } from "../modules/registryTypes";
import { placeNearDeskAnchor } from "./placeNearFlow";

export function expandWalk(steps: readonly RouteWalkStep[], nodes: Node[], edges: Edge[],
  registry: readonly Pick<ModuleDef, "id" | "requires" | "make">[]) {
  const modules = new Map(registry.map(mod => [mod.id, mod]));
  const placed = new Set(nodes.map(node => node.id));
  const addedNodes: Node[] = [];
  const addedEdges: Edge[] = [];
  const edgeIds = new Set(edges.map(edge => edge.id));
  function place(id: string) {
    const mod = modules.get(id);
    if (!mod || placed.has(id)) return;
    placed.add(id);
    mod.requires?.forEach(place);
    const current = [...nodes, ...addedNodes];
    addedNodes.push(mod.make(placeNearDeskAnchor(current, current.length + 1)));
  }
  let previous: string | undefined;
  let unmapped = 0;
  for (const { moduleId } of steps) {
    if (!moduleId || !modules.has(moduleId)) {
      previous = undefined;
      unmapped++;
      continue;
    }
    place(moduleId);
    if (previous && previous !== moduleId) {
      const id = `walk:${previous}:${moduleId}`;
      if (!edgeIds.has(id)) {
        edgeIds.add(id);
        addedEdges.push({ id, source: previous, target: moduleId, markerEnd: { type: MarkerType.ArrowClosed } });
      }
    }
    previous = moduleId;
  }
  return { addedNodes, addedEdges, unmapped };
}
