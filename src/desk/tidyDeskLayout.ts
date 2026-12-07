/**
 * Corridor tidy — left→right lanes, stack in-lane with real gaps.
 * Not a graph lib: fixed columns for buy → bridge → DEX → tools.
 */
import type { Node } from "@xyflow/react";
import { LITE_RPC_NODE_ID } from "../modules/lite-rpc";
import { ROUTE_WALK_ID } from "../modules/route-walk";
import { TREZOR_FROM_ID, TREZOR_TO_ID } from "../modules/trezor-hop";
import { WALLET_SEND_ID } from "../modules/wallet-send";
import { TX_HISTORY_ID } from "../modules/tx-history";
import { clampDeskPos, FLOW_DESK_ANCHOR } from "./placeNearFlow";

const NETWORK_ID = "network-pulsechain";

/** Lane columns (flow x) — wide enough that edges read as a map. */
const LANE_X = [40, 400, 780, 1180, 1600, 2000] as const;

type Lane = 0 | 1 | 2 | 3 | 4 | 5;

const ENTRY_IDS = new Set([
  "onramp-coinbase",
  "entry-kraken",
  "entry-0xcoast",
  "entry-oldglory",
  "entry-rampnow",
  "entry-peer",
  "bridge-provex",
  "entry-gibs",
  "entry-umbra",
  "entry-pulseln",
  "entry-liberty",
  "entry-changenow",
  "entry-rubic",
]);

const BRIDGE_IDS = new Set([
  "pulse-bridge",
  "bridge-liberty",
  "bridge-tokens-express",
]);

const DEX_IDS = new Set([
  "trade-pulsex",
  "trade-piteas",
  "trade-9mm",
  "trade-grid",
  "trade-hoodi",
  "trade-test-market",
]);

const LP_IDS = new Set(["trade-pulsex-lp"]);

/** Preferred order inside a lane (unknowns last, stable by id). */
const ETH_NETWORK_ID = "network-ethereum";

/** Coinbase → ETH RPC → Bridge → Pulse home · DEX · tools */
const LANE_ORDER: Record<number, string[]> = {
  0: [
    "onramp-coinbase",
    "entry-0xcoast",
    "entry-oldglory",
    "bridge-provex",
    "entry-kraken",
    "entry-peer",
    "entry-rampnow",
    "entry-rubic",
  ],
  1: [ETH_NETWORK_ID],
  2: ["pulse-bridge", "bridge-liberty"],
  /* z-band 3: Network + Lite RPC spawn together (Lite beside Network) */
  3: [NETWORK_ID, LITE_RPC_NODE_ID],
  4: [
      "trade-pulsex",
      "trade-9mm",
      "trade-piteas",
      "trade-pulsex-lp",
      "trade-grid",
      "trade-hoodi",
      "trade-test-market",
    ],
  5: [
    "pulse-coins",
    "pulse-tape",
    "pulse-bubbles",
    "pulse-hex",
    "lend-liquidloans",
    "lend-phiat",
    "lend-powercity",
    "phux-vault",
    "perp-phame",
    "pulse-portfolio",
    "ecosystem-atlas",
    "ecosystem-stats",
    "trezor-wallet",
    "wallet-watch",
    "desk-reach",
    "rpc-pulsechain",
  ],
};

const WALLET_HOP_IDS = new Set<string>([
  TREZOR_FROM_ID,
  WALLET_SEND_ID,
  TREZOR_TO_ID,
]);

/** Tall/wide earn faces — match pulse-hex chart + stake pitch. */
const WIDE_CARD_PITCH = 520;

const WIDE_CARD_IDS = new Set([
  "pulse-hex",
  "lend-liquidloans",
  "lend-phiat",
  "lend-powercity",
  "phux-vault",
  "perp-phame",
]);

function isWideDeskCard(node: Node): boolean {
  if (WIDE_CARD_IDS.has(node.id)) return true;
  return (
    node.type === "hex" ||
    node.type === "liquid-loans" ||
    node.type === "phiat" ||
    node.type === "powercity" ||
    node.type === "phux" ||
    node.type === "phame"
  );
}

function deskCardWidth(node: Node): number | undefined {
  return isWideDeskCard(node) ? WIDE_CARD_PITCH : undefined;
}

function laneFor(node: Node): Lane | "wallet-hop" {
  if (
    WALLET_HOP_IDS.has(node.id) ||
    node.type === "trezor-hop" ||
    node.type === "wallet-send"
  )
    return "wallet-hop";
  if (ENTRY_IDS.has(node.id) || node.type === "entry" || node.type === "provex")
    return 0;
  if (node.type === "onramp") return 0;
  if (node.id === ETH_NETWORK_ID || node.type === "network-eth") return 1;
  if (BRIDGE_IDS.has(node.id) || node.type === "bridge") return 2;
  if (node.id === NETWORK_ID || node.type === "network") return 3;
  if (node.id === LITE_RPC_NODE_ID || node.type === "lite-rpc") return 3;
  if (
    DEX_IDS.has(node.id) ||
    node.type === "trade" ||
    node.type === "grid-bot"
  )
    return 4;
  if (LP_IDS.has(node.id) || node.type === "pulsex-lp") return 4;
  return 5;
}

/** Vertical pitch — must clear tall trade cards or they stack into a pile. */
function stackGap(node: Node): number {
  if (
    node.type === "hoodi-swap" ||
    node.id === "trade-hoodi" ||
    node.type === "test-market" ||
    node.id === "trade-test-market" ||
    node.type === "grid-bot" ||
    node.id === "trade-grid"
  )
    return 280;
  if (node.type === "trade" || DEX_IDS.has(node.id)) return 520;
  if (node.type === "ecosystem-atlas" || node.id === "ecosystem-atlas")
    return 360;
  if (node.type === "ecosystem-stats" || node.id === "ecosystem-stats")
    return 520;
  if (node.type === "trezor-wallet" || node.id === "trezor-wallet")
    return 480;
  if (node.type === "coins" || node.id === "pulse-coins") return 220;
  if (isWideDeskCard(node)) return WIDE_CARD_PITCH;
  if (node.type === "portfolio" || node.id === "pulse-portfolio") return 320;
  if (node.type === "bridge" || node.id === "pulse-bridge") return 340;
  if (node.type === "network-eth" || node.id === ETH_NETWORK_ID) return 320;
  /* Coinbase door holds average-walk fold — leave room */
  if (node.type === "onramp") return 340;
  if (node.type === "provex" || node.id === "bridge-provex") return 360;
  if (node.type === "lite-rpc" || node.id === LITE_RPC_NODE_ID) return 300;
  if (node.type === "revoke" || node.id === "wallet-revoke") return 320;
  if (node.type === "trezor-hop" || node.type === "wallet-send") return 300;
  return 220;
}

function sortLane(nodes: Node[], lane: number): Node[] {
  const pref = LANE_ORDER[lane] ?? [];
  return [...nodes].sort((a, b) => {
    const ia = pref.indexOf(a.id);
    const ib = pref.indexOf(b.id);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return a.id.localeCompare(b.id);
  });
}

/**
 * Reposition every node into buy→bridge→DEX→tools columns.
 * Preserves node data; only `position` changes.
 * Drops retired map cards (tx-history, CEX round-trip banner module).
 */
export function tidyDeskNodes(nodes: Node[]): Node[] {
  const live = nodes.filter(
    (n) =>
      n.id !== TX_HISTORY_ID &&
      n.type !== "tx-history" &&
      n.id !== ROUTE_WALK_ID &&
      n.type !== "route-walk",
  );
  const byLane = new Map<Lane, Node[]>();
  const walletHop: Node[] = [];
  for (const n of live) {
    const lane = laneFor(n);
    if (lane === "wallet-hop") {
      walletHop.push(n);
      continue;
    }
    const list = byLane.get(lane) ?? [];
    list.push(n);
    byLane.set(lane, list);
  }

  const pos = new Map<string, { x: number; y: number }>();
  const laneTop = FLOW_DESK_ANCHOR.y - 40;
  let maxBottom = laneTop;

  {
    const lane0 = sortLane(byLane.get(0) ?? [], 0);
    let y0 = FLOW_DESK_ANCHOR.y;
    for (const n of lane0) {
      pos.set(n.id, { x: LANE_X[0], y: y0 });
      y0 += stackGap(n);
    }
    maxBottom = Math.max(maxBottom, y0);
  }

  for (const lane of [1, 2, 3, 4, 5] as Lane[]) {
    const ordered = sortLane(byLane.get(lane) ?? [], lane);
    let y = laneTop;
    for (const n of ordered) {
      pos.set(n.id, { x: LANE_X[lane], y });
      y += stackGap(n);
    }
    maxBottom = Math.max(maxBottom, y);
  }

  /* Trezor → Send → Trezor — horizontal strip under the corridor */
  if (walletHop.length) {
    const hopY = maxBottom + 40;
    const order: string[] = [TREZOR_FROM_ID, WALLET_SEND_ID, TREZOR_TO_ID];
    const sorted = [...walletHop].sort((a, b) => {
      const ia = order.indexOf(a.id);
      const ib = order.indexOf(b.id);
      if (ia >= 0 && ib >= 0) return ia - ib;
      if (ia >= 0) return -1;
      if (ib >= 0) return 1;
      return a.id.localeCompare(b.id);
    });
    const xs = [LANE_X[0], LANE_X[1], LANE_X[2]] as const;
    sorted.forEach((n, i) => {
      const row = Math.floor(i / xs.length);
      pos.set(n.id, { x: xs[i % xs.length]!, y: hopY + row * 300 });
    });
  }

  const packed = live.map((n) => {
    const raw = pos.get(n.id);
    const w = deskCardWidth(n);
    const nextPos = raw ? clampDeskPos(raw) : n.position;
    const posSame =
      nextPos.x === n.position.x && nextPos.y === n.position.y;
    const widthSame = w === undefined || n.style?.width === w;
    if (posSame && widthSame) return n;
    return {
      ...n,
      position: posSame ? n.position : nextPos,
      ...(w !== undefined ? { style: { ...n.style, width: w } } : {}),
    };
  });
  return packed.length === nodes.length && packed.every((node, i) => node === nodes[i])
    ? nodes
    : packed;
}

function deskLiveNodes(nodes: Node[]): { byLane: Map<Lane, Node[]>; walletHop: Node[] } {
  const live = nodes.filter(
    (n) =>
      n.id !== TX_HISTORY_ID &&
      n.type !== "tx-history" &&
      n.id !== ROUTE_WALK_ID &&
      n.type !== "route-walk",
  );
  const byLane = new Map<Lane, Node[]>();
  const walletHop: Node[] = [];
  for (const n of live) {
    const lane = laneFor(n);
    if (lane === "wallet-hop") {
      walletHop.push(n);
      continue;
    }
    const list = byLane.get(lane) ?? [];
    list.push(n);
    byLane.set(lane, list);
  }
  return { byLane, walletHop };
}

/** Corridor order for walk authoring — lanes left→right, no map positions in file. */
export function deskNodesInWalkOrder(nodes: Node[]): Node[] {
  const { byLane, walletHop } = deskLiveNodes(nodes);
  const ordered: Node[] = [];
  ordered.push(...sortLane(byLane.get(0) ?? [], 0));
  for (const lane of [1, 2, 3, 4, 5] as Lane[]) {
    ordered.push(...sortLane(byLane.get(lane) ?? [], lane));
  }
  if (walletHop.length) {
    const hopOrder: string[] = [TREZOR_FROM_ID, WALLET_SEND_ID, TREZOR_TO_ID];
    ordered.push(
      ...[...walletHop].sort((a, b) => {
        const ia = hopOrder.indexOf(a.id);
        const ib = hopOrder.indexOf(b.id);
        if (ia >= 0 && ib >= 0) return ia - ib;
        if (ia >= 0) return -1;
        if (ib >= 0) return 1;
        return a.id.localeCompare(b.id);
      }),
    );
  }
  return ordered;
}
