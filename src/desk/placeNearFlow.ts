import type { Node } from "@xyflow/react";

const NETWORK_ID = "network-pulsechain";

/** Default Pulse network node — flow-space anchor for new drops. */
export const FLOW_DESK_ANCHOR = { x: 80, y: 160 };

/** hours-098 — never park a card on a negative coord you cannot pan to */
export function clampDeskPos(p: { x: number; y: number }): {
  x: number;
  y: number;
} {
  return { x: Math.max(0, p.x), y: Math.max(0, p.y) };
}

function overlapsExisting(
  nodes: Node[],
  x: number,
  y: number,
  pad = 48,
): boolean {
  return nodes.some(
    (n) => Math.abs(n.position.x - x) < pad && Math.abs(n.position.y - y) < pad,
  );
}

/** Flow coords near the network / desk mass — never screenToFlow (viewport-safe). */
export function flowAnchorFromNodes(nodes: Node[]): { x: number; y: number } {
  const network = nodes.find(
    (n) => n.id === NETWORK_ID || n.type === "network",
  );
  if (network) {
    return clampDeskPos({ x: network.position.x, y: network.position.y });
  }
  const peer = nodes.filter((n) => n.id !== NETWORK_ID);
  if (peer.length === 0) {
    return { ...FLOW_DESK_ANCHOR };
  }
  let sx = 0;
  let sy = 0;
  for (const n of peer) {
    sx += n.position.x;
    sy += n.position.y;
  }
  return clampDeskPos({ x: sx / peer.length, y: sy / peer.length });
}

/** Shelf / Suggest-Apply batch placement — fans out beside the anchor corridor. */
export function placeNearDeskAnchor(
  nodes: Node[],
  dropIndex: number,
): { x: number; y: number } {
  const anchor = flowAnchorFromNodes(nodes);
  const i = Math.max(1, dropIndex);
  let col = (i - 1) % 4;
  let row = Math.floor((i - 1) / 4);
  let attempt = 0;
  /* hours-101 — two drops do not land on the same spot */
  while (attempt < 24) {
    const candidate = clampDeskPos({
      x: anchor.x + 260 + col * 200 + attempt * 24,
      y: anchor.y + row * 130 + col * 18 + attempt * 16,
    });
    if (!overlapsExisting(nodes, candidate.x, candidate.y)) {
      return candidate;
    }
    attempt += 1;
    col = (col + 1) % 4;
    if (attempt % 4 === 0) row += 1;
  }
  return clampDeskPos({
    x: anchor.x + 260 + (i % 4) * 200 + i * 12,
    y: anchor.y + Math.floor(i / 4) * 130 + i * 10,
  });
}