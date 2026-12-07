import type { Edge, Node } from "@xyflow/react";
import { isAttachedMiniRpc, PULSE_DESK_CHAIN_ID } from "../modules/rpc-endpoints";
import { deskNodesInWalkOrder } from "./tidyDeskLayout";
import type { RouteWalkKind, RouteWalkStep } from "../modules/route-walk";
import {
  WALK_PACK_VERSION,
  type WalkPackV1,
} from "../modules/walkPack";

function nodeLabel(node: Node): string {
  const data = node.data;
  if (data && typeof data === "object" && "label" in data &&
      typeof (data as { label?: unknown }).label === "string") {
    const label = (data as { label: string }).label.trim();
    if (label) return label;
  }
  return node.id;
}

export function walkKindForDeskNode(node: Node): RouteWalkKind {
  const type = node.type ?? "";
  const id = node.id;
  if (type === "onramp" || type === "entry" || type === "provex" || id.startsWith("entry-")) {
    return "door";
  }
  if (
    type === "network-eth" ||
    type === "trezor-wallet" ||
    type === "trezor-hop" ||
    type === "wallet-send" ||
    type === "wallet-watch" ||
    id === "trezor-wallet"
  ) {
    return "wallet";
  }
  if (type === "bridge" || id.startsWith("bridge-") || id === "pulse-bridge") return "bridge";
  if (type === "trade" || type === "grid-bot" || type === "hoodi-swap" || type === "pulsex-lp" ||
      id.startsWith("trade-")) {
    return "dex";
  }
  if (type === "hex" || type === "tape" || type === "bubbles") return "chart";
  if (
    type === "liquid-loans" ||
    type === "phiat" ||
    type === "powercity" ||
    type === "phux" ||
    type === "phame" ||
    id.startsWith("lend-")
  ) {
    return "lend";
  }
  if (type === "network" || type === "lite-rpc" || id === "network-pulsechain") return "play";
  if (type === "portfolio" || type === "desk-reach" || type === "coins" ||
      type === "ecosystem-atlas" || type === "ecosystem-stats" || type === "research") {
    return "data";
  }
  return "data";
}

function stepDetail(kind: RouteWalkKind): string {
  if (kind === "door") return "Review fees and open the provider in your browser.";
  if (kind === "wallet") return "Network or signing hop on your desk.";
  if (kind === "bridge") return "Bridge leg — clear-sign when you broadcast.";
  if (kind === "dex") return "Swap or LP module on Pulse.";
  if (kind === "stake") return "Earn / stake face — read-only until you sign.";
  if (kind === "chart") return "Chart or tape — planning data only.";
  if (kind === "play") return "Pulse home RPC or lab attach.";
  return "Desk module — view or configure before any write.";
}

/** Param hints for walk replay — no calldata / forced writes. */
export function paramsHintsForDeskNode(
  node: Node,
): RouteWalkStep["params"] | undefined {
  const id = node.id;
  if (id === "network-pulsechain" || (node.type === "network" && id.includes("pulse"))) {
    return { chainId: PULSE_DESK_CHAIN_ID };
  }
  if (id === "network-ethereum" || node.type === "network-eth") {
    return { chainId: 1 };
  }
  if (node.type === "bridge" || id.includes("bridge")) {
    return { leg: "bridge", hint: "fee + clear-sign on broadcast" };
  }
  if (node.type === "trade" || id.startsWith("trade-")) {
    return { venue: id.replace(/^trade-/, ""), hint: "quote then clear-sign" };
  }
  if (node.type === "onramp" || node.type === "entry" || node.type === "provex") {
    return { door: id, hint: "open site · no desk broadcast" };
  }
  if (node.type === "wallet-send" || id === "wallet-send") {
    const data = node.data as { tokenId?: string; amount?: string } | undefined;
    const params: Record<string, string> = { hint: "clear-sign send" };
    if (data?.tokenId?.trim()) params.token = data.tokenId.trim();
    if (data?.amount?.trim()) params.amount = data.amount.trim();
    return params;
  }
  if (node.type === "trezor-hop" || node.type === "trezor-wallet") {
    return { hint: "hardware path — Connect + clear-sign" };
  }
  return undefined;
}

/** Ordered arrow labels along the desk walk corridor (story hints only). */
export function deskArrowPathLabels(nodes: Node[], edges: readonly Edge[]): string[] {
  const ordered = deskNodesInWalkOrder(nodes);
  if (ordered.length < 2) return [];
  const idIndex = new Map(ordered.map((n, i) => [n.id, i]));
  const onPath = edges.filter(
    (e) => idIndex.has(e.source) && idIndex.has(e.target),
  );
  const labels: string[] = [];
  for (let i = 0; i < ordered.length - 1; i++) {
    const a = ordered[i]!;
    const b = ordered[i + 1]!;
    const linked = onPath.some(
      (e) =>
        (e.source === a.id && e.target === b.id) ||
        (e.source === b.id && e.target === a.id),
    );
    if (linked) {
      labels.push(`${nodeLabel(a)} → ${nodeLabel(b)}`);
    }
  }
  if (!labels.length && onPath.length) {
    const sorted = [...onPath].sort((x, y) => {
      const ax = idIndex.get(x.source) ?? 999;
      const bx = idIndex.get(y.source) ?? 999;
      return ax - bx;
    });
    for (const e of sorted) {
      const from = ordered.find((n) => n.id === e.source);
      const to = ordered.find((n) => n.id === e.target);
      if (from && to) labels.push(`${nodeLabel(from)} → ${nodeLabel(to)}`);
    }
  }
  return labels;
}

export function stepsFromDeskNodes(nodes: Node[]): RouteWalkStep[] {
  const ordered = deskNodesInWalkOrder(nodes);
  const steps: RouteWalkStep[] = [];
  const seen = new Set<string>();
  for (const node of ordered) {
    if (seen.has(node.id)) continue;
    seen.add(node.id);
    const kind = walkKindForDeskNode(node);
    const label = nodeLabel(node);
    const params = paramsHintsForDeskNode(node);
    steps.push({
      id: `desk-${node.id}`,
      moduleId: node.id,
      label,
      detail: stepDetail(kind),
      kind,
      ...(params ? { params } : {}),
    });
  }
  return steps;
}

export type BuildDeskWalkOptions = {
  id?: string;
  title?: string;
  edges?: readonly Edge[];
  deskRpcUrl?: string;
  preferMiniRpcForPackAudit?: boolean;
};

export function buildWalkPackFromDesk(
  nodes: Node[],
  options: BuildDeskWalkOptions = {},
): WalkPackV1 {
  const steps = stepsFromDeskNodes(nodes);
  const stamp = new Date().toISOString();
  const walkId = options.id?.trim() || `desk-walk-${stamp.slice(0, 10)}`;
  const arrowPath = options.edges?.length
    ? deskArrowPathLabels(nodes, options.edges)
    : [];
  const sources = ["desk:current-map"];
  if (arrowPath.length) {
    sources.push(`desk:arrows:${arrowPath.join(" | ")}`);
  }
  const deskRpc = options.deskRpcUrl?.trim();
  const preferMini =
    options.preferMiniRpcForPackAudit === true &&
    !!deskRpc &&
    isAttachedMiniRpc(deskRpc);
  if (preferMini) sources.push("desk:prefer-mini-pack-audit");
  return {
    v: WALK_PACK_VERSION,
    walk: {
      id: walkId,
      title: options.title?.trim() || "Desk path",
      steps,
    },
    provenance: {
      generatedAt: stamp,
      generator: "pulse-sandbox:desk-walk-author",
      author: "desk",
      chainId: PULSE_DESK_CHAIN_ID,
      sources,
      ...(preferMini
        ? { preferAttachedMiniRpc: true as const, packAuditRpc: deskRpc }
        : {}),
    },
  };
}