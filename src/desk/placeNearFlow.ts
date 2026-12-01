import type { Node } from "@xyflow/react";

const NETWORK_ID = "network-pulsechain";

/** Default Pulse network node — flow-space anchor for new drops. */
export const FLOW_DESK_ANCHOR = { x: 80, y: 160 };

/** Flow coords near the network / desk mass — never screenToFlow (viewport-safe). */
export function flowAnchorFromNodes(nodes: Node[]): { x: number; y: number } {
  const network = nodes.find(
    (n) => n.id === NETWORK_ID || n.type === "network",
  );
  if (network) {
    return { x: network.position.x, y: network.position.y };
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
  return { x: sx / peer.length, y: sy / peer.length };
}

/** Shelf / Suggest-Apply batch placement — fans out beside the anchor corridor. */
export function placeNearDeskAnchor(
  nodes: Node[],
  dropIndex: number,
): { x: number; y: number } {
  const anchor = flowAnchorFromNodes(nodes);
  const i = Math.max(1, dropIndex);
  const col = (i - 1) % 4;
  const row = Math.floor((i - 1) / 4);
  return {
    x: anchor.x + 260 + col * 200,
    y: anchor.y - 20 + row * 130 + col * 18,
  };
}