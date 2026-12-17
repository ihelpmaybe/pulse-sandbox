import type { Edge, Node } from "@xyflow/react";
import { reviveAtlasPersistedNodes } from "./deskAtlasPersist";
import { normalizeBubblesNodeData } from "../modules/bubbles";

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null;
}

/** Strip oversized lastQuote payloads when serialized JSON exceeds 8KB. */
export const LAST_QUOTE_MAX_BYTES = 8 * 1024;

const LAST_QUOTE_KEEP_KEYS = [
  "amountInWei",
  "amountOutWei",
  "destAmountWei",
  "at",
  "venue",
  "venueId",
  "router",
] as const;

function slimLastQuote(lq: Record<string, unknown>): Record<string, unknown> {
  const slim: Record<string, unknown> = {};
  for (const key of LAST_QUOTE_KEEP_KEYS) {
    if (key in lq) slim[key] = lq[key];
  }
  return slim;
}

/** If serialized lastQuote exceeds N bytes, keep wei + at (+ venue id) only. */
export function stripHugeLastQuote(
  lq: Record<string, unknown>,
  maxBytes = LAST_QUOTE_MAX_BYTES,
): Record<string, unknown> {
  try {
    if (JSON.stringify(lq).length <= maxBytes) return lq;
  } catch {
    return slimLastQuote(lq);
  }
  return slimLastQuote(lq);
}

/** Persist/export: drop Rubic compare rows (re-fetch on open; keeps JSON small). */
export function stripPersistLastQuote(
  lq: Record<string, unknown>,
): Record<string, unknown> {
  const next = stripHugeLastQuote(lq);
  if (!("compareProviders" in next)) return next;
  const { compareProviders: _, ...rest } = next;
  return rest;
}

/** Preserve quote stamps on shelf nodes; strip huge blobs on persist. */
function reviveNodeLastQuote(node: Node): Node {
  if (!isRecord(node.data)) return node;
  const data = node.data;
  const lq = data.lastQuote;
  if (lq === undefined || lq === null) return node;
  if (!isRecord(lq)) {
    const { lastQuote: _, ...rest } = data;
    return { ...node, data: rest };
  }
  const next = stripPersistLastQuote(lq);
  if (next === lq) return node;
  return { ...node, data: { ...data, lastQuote: next } };
}

/** Lite RPC mode rides on node.data next to desk.rpcUrl — revive legacy null/missing. */
function reviveLiteRpcMode(node: Node): Node {
  if (node.id !== "lite-rpc" && node.type !== "lite-rpc") return node;
  if (!isRecord(node.data)) {
    return { ...node, data: { mode: null } };
  }
  const mode = node.data.mode;
  if (mode === "local" || mode === "hosted" || mode === null) return node;
  return { ...node, data: { ...node.data, mode: null } };
}

/** Map legacy BubblesWindow / BubblesSizeMode into BubblesMetric on load. */
function reviveBubblesNode(node: Node): Node {
  if (node.type !== "bubbles") return node;
  if (!isRecord(node.data)) {
    return { ...node, data: normalizeBubblesNodeData({}) };
  }
  return { ...node, data: normalizeBubblesNodeData(node.data) };
}

export function normalizePersistedNodes(nodes: Node[]): Node[] {
  return reviveAtlasPersistedNodes(
    nodes.map((n) =>
      reviveBubblesNode(reviveLiteRpcMode(reviveNodeLastQuote(n))),
    ),
  );
}

export function dropEdgesToMissing(nodes: Node[], edges: Edge[]): Edge[] {
  const ids = new Set(nodes.map((n) => n.id));
  /* Keep handles — dragged ends round-trip through save / export / import. */
  return edges
    .filter((e) => e.source !== e.target && ids.has(e.source) && ids.has(e.target))
    .map((e) => ({
      ...e,
      sourceHandle: e.sourceHandle,
      targetHandle: e.targetHandle,
    }));
}

export function sanitizePersistedNodes(rawNodes: unknown[]): Node[] {
  const seen = new Set<string>();
  const out: Node[] = [];
  for (const item of rawNodes) {
    if (!isRecord(item) || typeof item.id !== "string" || !item.id.trim()) {
      continue;
    }
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    const rawPos = isRecord(item.position) ? item.position : null;
    const x =
      rawPos && typeof rawPos.x === "number" && Number.isFinite(rawPos.x)
        ? rawPos.x
        : 0;
    const y =
      rawPos && typeof rawPos.y === "number" && Number.isFinite(rawPos.y)
        ? rawPos.y
        : 0;
    const data = isRecord(item.data) ? item.data : {};
    out.push({
      ...(item as Node),
      position: { x, y },
      data,
    });
  }
  return out;
}

export function sanitizePersistedEdges(rawEdges: unknown[]): Edge[] {
  const seen = new Set<string>();
  const out: Edge[] = [];
  for (const item of rawEdges) {
    if (
      !isRecord(item) ||
      typeof item.source !== "string" ||
      typeof item.target !== "string" ||
      !item.source ||
      !item.target ||
      item.source === item.target
    ) {
      continue;
    }
    const id =
      typeof item.id === "string" && item.id.trim()
        ? item.id
        : `e-${item.source}-${item.target}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ ...(item as Edge), id });
  }
  return out;
}
