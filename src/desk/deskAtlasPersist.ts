import type { Node } from "@xyflow/react";
import {
  defaultAtlasNodeData,
  defaultEcoDoorData,
} from "../modules/ecoDoor";

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null;
}

const ECO_ID_PREFIX = "eco-";

/** Atlas panel doors and capital eco-doors — must round-trip through desk save/load. */
export function isAtlasPersistedNode(node: Node): boolean {
  if (node.type === "eco-door" || node.type === "ecosystem-atlas") return true;
  if (typeof node.id === "string" && node.id.startsWith(ECO_ID_PREFIX)) return true;
  return node.id === "ecosystem-atlas";
}

function catalogIdFromEcoNode(node: Node): string | null {
  if (isRecord(node.data) && typeof node.data.catalogId === "string") {
    return node.data.catalogId;
  }
  if (typeof node.id === "string" && node.id.startsWith(ECO_ID_PREFIX)) {
    return node.id.slice(ECO_ID_PREFIX.length);
  }
  return null;
}

/** Re-hydrate catalog-backed fields; keep position and user-placed layout. */
export function reviveEcoDoorNode(node: Node): Node {
  if (node.type !== "eco-door" && !node.id.startsWith(ECO_ID_PREFIX)) return node;
  const catalogId = catalogIdFromEcoNode(node);
  if (!catalogId) return { ...node, type: "eco-door" };
  const fresh = defaultEcoDoorData(catalogId);
  const saved = isRecord(node.data) ? node.data : {};
  return {
    ...node,
    id: `${ECO_ID_PREFIX}${catalogId}`,
    type: "eco-door",
    data: {
      ...fresh,
      ...saved,
      catalogId,
      origin:
        typeof saved.origin === "string" && saved.origin.length > 0
          ? saved.origin
          : fresh.origin,
      feeHop: isRecord(saved.feeHop) ? saved.feeHop : fresh.feeHop,
    },
  };
}

export function reviveEcosystemAtlasNode(node: Node): Node {
  if (node.type !== "ecosystem-atlas" && node.id !== "ecosystem-atlas") return node;
  const fresh = defaultAtlasNodeData();
  const saved = isRecord(node.data) ? node.data : {};
  return {
    ...node,
    id: "ecosystem-atlas",
    type: "ecosystem-atlas",
    data: { ...fresh, ...saved },
  };
}

export function reviveAtlasPersistedNodes(nodes: Node[]): Node[] {
  return nodes.map((n) => reviveEcosystemAtlasNode(reviveEcoDoorNode(n)));
}