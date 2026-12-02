/**
 * Lane R5 — auto-wire fee corridor edges when key modules are on the desk.
 * CEX class → Ethereum → OmniBridge → PulseX.
 * Pulse-native (Coast, Old Glory) → PulseX. The desk RPC is the top-corner chip, not a map hop.
 */
import type { Edge } from "@xyflow/react";
import { PULSE_BRIDGE } from "../modules/bridge";
import { FEE_MAP_MODULE } from "../modules/fee-map";
import { COAST_MODULE } from "../modules/coast";
import {
  CEX_EVM_ENTRY_IDS,
  ENTRY_DOORS,
  ENTRY_MODULE_IDS,
  PULSE_NATIVE_ENTRY_IDS,
} from "../modules/entries";
import { KRAKEN_MODULE } from "../modules/kraken";
import { LIBERTY_MODULE } from "../modules/liberty";
import { ONRAMP_MODULE } from "../modules/onramp";
import { PULSE_PORTFOLIO } from "../modules/portfolio";
import { PROVEX_MODULE } from "../modules/provex";
import { tradeModuleId } from "../modules/trade";
import { WALLET_WATCH_MODULE } from "../modules/wallet-watch";
import { LIQUID_LOANS_MODULE } from "../modules/liquidLoans";
import { PHIAT_MODULE } from "../modules/phiat";
import { POWERCITY_MODULE } from "../modules/powercity";
import { PHUX_MODULE } from "../modules/phux";
import { PHAME_MODULE } from "../modules/phame";
import { TREZOR_FROM_ID, TREZOR_TO_ID } from "../modules/trezor-hop";
import { WALLET_SEND_ID } from "../modules/wallet-send";

const PRIORITY_ENTRY_IDS = [
  LIBERTY_MODULE.id,
  COAST_MODULE.id,
  "entry-oldglory",
  KRAKEN_MODULE.id,
] as const;

export const CORRIDOR_ONRAMP_ID = ONRAMP_MODULE.id;
export const CORRIDOR_ETH_ID = "network-ethereum";
export const CORRIDOR_PROVEX_ID = PROVEX_MODULE.id;
export const CORRIDOR_BRIDGE_ID = PULSE_BRIDGE.id;
export const CORRIDOR_PULSEX_ID = tradeModuleId("pulsex");
export const CORRIDOR_PITEAS_ID = tradeModuleId("piteas");
export const CORRIDOR_9MM_ID = tradeModuleId("9mm");
export const CORRIDOR_FEE_MAP_ID = FEE_MAP_MODULE.id;
export const CORRIDOR_WATCH_ID = WALLET_WATCH_MODULE.id;
export const CORRIDOR_PORTFOLIO_ID = PULSE_PORTFOLIO.id;
export const CORRIDOR_COINS_ID = "pulse-coins";
export const CORRIDOR_HEX_ID = "pulse-hex";
export const CORRIDOR_LIQUIDLOANS_ID = LIQUID_LOANS_MODULE.id;
export const CORRIDOR_PHIAT_ID = PHIAT_MODULE.id;
export const CORRIDOR_POWERCITY_ID = POWERCITY_MODULE.id;
export const CORRIDOR_PHUX_ID = PHUX_MODULE.id;
export const CORRIDOR_PHAME_ID = PHAME_MODULE.id;

const SHELF_EARN_CORRIDOR_MODULES: readonly {
  modId: string;
  slug: string;
}[] = [
  { modId: CORRIDOR_LIQUIDLOANS_ID, slug: "liquidloans" },
  { modId: CORRIDOR_PHIAT_ID, slug: "phiat" },
  { modId: CORRIDOR_POWERCITY_ID, slug: "powercity" },
  { modId: CORRIDOR_PHUX_ID, slug: "phux" },
  { modId: CORRIDOR_PHAME_ID, slug: "phame" },
];

/** Shelf module ids that trigger corridor edge sync on add. */
export const CORRIDOR_TRIGGER_MODULE_IDS = new Set<string>([
  CORRIDOR_ONRAMP_ID,
  CORRIDOR_ETH_ID,
  ...PRIORITY_ENTRY_IDS,
  ...ENTRY_MODULE_IDS,
  CORRIDOR_PROVEX_ID,
  CORRIDOR_BRIDGE_ID,
  CORRIDOR_PULSEX_ID,
  CORRIDOR_PITEAS_ID,
  CORRIDOR_9MM_ID,
  CORRIDOR_FEE_MAP_ID,
  CORRIDOR_WATCH_ID,
  CORRIDOR_PORTFOLIO_ID,
  CORRIDOR_COINS_ID,
  CORRIDOR_HEX_ID,
  CORRIDOR_LIQUIDLOANS_ID,
  CORRIDOR_PHIAT_ID,
  CORRIDOR_POWERCITY_ID,
  CORRIDOR_PHUX_ID,
  CORRIDOR_PHAME_ID,
  TREZOR_FROM_ID,
  WALLET_SEND_ID,
  TREZOR_TO_ID,
]);

export type CorridorEdgeRule = {
  id: string;
  source: string;
  target: string;
  requires: readonly string[];
};

/** Pulse-native + fiat/instant that land without Omni ETH hop. */
const ENTRY_PULSEX_SOURCE_IDS: readonly string[] = [
  ...new Set([
    LIBERTY_MODULE.id,
    COAST_MODULE.id,
    ...PULSE_NATIVE_ENTRY_IDS,
    "entry-rampnow",
    "entry-changenow",
    "entry-simpleswap",
    "entry-rubic",
  ]),
];

/** Non-CEX bridge doors (CEX uses ETH hop when Ethereum module is present). */
const ENTRY_BRIDGE_SOURCE_IDS: readonly string[] = [
  "entry-pulseswap",
  "entry-tokensexpress",
];

function edgeId(kind: string, sourceId: string): string {
  return `e-${sourceId}-${kind}`;
}

function entryPulsexRules(): CorridorEdgeRule[] {
  return ENTRY_PULSEX_SOURCE_IDS.map((source) => ({
    id: edgeId("pulsex", source),
    source,
    target: CORRIDOR_PULSEX_ID,
    requires: [source, CORRIDOR_PULSEX_ID],
  }));
}

function entryBridgeRules(): CorridorEdgeRule[] {
  return ENTRY_BRIDGE_SOURCE_IDS.map((source) => ({
    id: edgeId("bridge", source),
    source,
    target: CORRIDOR_BRIDGE_ID,
    requires: [source, CORRIDOR_BRIDGE_ID],
  }));
}

/** CEX → Ethereum RPC (when ETH module on desk). */
function cexEthRules(): CorridorEdgeRule[] {
  return CEX_EVM_ENTRY_IDS.map((source) => ({
    id: edgeId("eth", source),
    source,
    target: CORRIDOR_ETH_ID,
    requires: [source, CORRIDOR_ETH_ID],
  }));
}

/** CEX → Omni when Ethereum node absent (legacy short-circuit). */
function cexBridgeFallbackRules(): CorridorEdgeRule[] {
  return CEX_EVM_ENTRY_IDS.map((source) => ({
    id: edgeId("bridge", source),
    source,
    target: CORRIDOR_BRIDGE_ID,
    requires: [source, CORRIDOR_BRIDGE_ID],
  }));
}

/** Entry / on-ramp → Fee Map when both nodes are on the desk. */
function entryFeeMapRules(): CorridorEdgeRule[] {
  const entryIds = new Set(ENTRY_MODULE_IDS);
  const fromDefs = ENTRY_DOORS.map((d) => d.moduleId);
  const sources = [
    CORRIDOR_ONRAMP_ID,
    ...fromDefs.filter((id) => entryIds.has(id)),
  ];
  return sources.map((source) => ({
    id: edgeId("feemap", source),
    source,
    target: CORRIDOR_FEE_MAP_ID,
    requires: [source, CORRIDOR_FEE_MAP_ID],
  }));
}

/** Wallet watch + pulse-coins + fee-map auto-wire for shelf earn / perp (mirrors pulse-hex). */
function shelfEarnCorridorRules(): CorridorEdgeRule[] {
  const rules: CorridorEdgeRule[] = [];
  for (const { modId, slug } of SHELF_EARN_CORRIDOR_MODULES) {
    rules.push(
      {
        id: `e-coins-${slug}`,
        source: CORRIDOR_COINS_ID,
        target: modId,
        requires: [CORRIDOR_COINS_ID, modId],
      },
      {
        id: `e-watch-${slug}`,
        source: CORRIDOR_WATCH_ID,
        target: modId,
        requires: [CORRIDOR_WATCH_ID, modId],
      },
      {
        id: `e-${slug}-feemap`,
        source: modId,
        target: CORRIDOR_FEE_MAP_ID,
        requires: [modId, CORRIDOR_FEE_MAP_ID],
      },
    );
  }
  return rules;
}

export const CORRIDOR_EDGE_RULES: readonly CorridorEdgeRule[] = [
  /* CEX → Ethereum → OmniBridge → PulseX. RPC is not a card on this path. */
  ...cexEthRules(),
  {
    id: "e-eth-bridge",
    source: CORRIDOR_ETH_ID,
    target: CORRIDOR_BRIDGE_ID,
    requires: [CORRIDOR_ETH_ID, CORRIDOR_BRIDGE_ID],
  },
  /* CEX → Bridge when Ethereum node absent — see corridorEdgesForDesk */
  ...cexBridgeFallbackRules(),
  ...entryBridgeRules(),
  ...entryPulsexRules(),
  ...entryFeeMapRules(),
  {
    id: "e-onramp-provex",
    source: CORRIDOR_ONRAMP_ID,
    target: CORRIDOR_PROVEX_ID,
    requires: [CORRIDOR_ONRAMP_ID, CORRIDOR_PROVEX_ID],
  },
  {
    id: "e-provex-pulsex",
    source: CORRIDOR_PROVEX_ID,
    target: CORRIDOR_PULSEX_ID,
    requires: [CORRIDOR_PROVEX_ID, CORRIDOR_PULSEX_ID],
  },
  {
    id: "e-provex-feemap",
    source: CORRIDOR_PROVEX_ID,
    target: CORRIDOR_FEE_MAP_ID,
    requires: [CORRIDOR_PROVEX_ID, CORRIDOR_FEE_MAP_ID],
  },
  {
    id: "e-bridge-pulsex",
    source: CORRIDOR_BRIDGE_ID,
    target: CORRIDOR_PULSEX_ID,
    requires: [CORRIDOR_BRIDGE_ID, CORRIDOR_PULSEX_ID],
  },
  {
    id: "e-bridge-piteas",
    source: CORRIDOR_BRIDGE_ID,
    target: CORRIDOR_PITEAS_ID,
    requires: [CORRIDOR_BRIDGE_ID, CORRIDOR_PITEAS_ID],
  },
  {
    id: "e-bridge-9mm",
    source: CORRIDOR_BRIDGE_ID,
    target: CORRIDOR_9MM_ID,
    requires: [CORRIDOR_BRIDGE_ID, CORRIDOR_9MM_ID],
  },
  {
    id: "e-pulsex-feemap",
    source: CORRIDOR_PULSEX_ID,
    target: CORRIDOR_FEE_MAP_ID,
    requires: [CORRIDOR_PULSEX_ID, CORRIDOR_FEE_MAP_ID],
  },
  {
    id: "e-pulsex-coins",
    source: CORRIDOR_PULSEX_ID,
    target: CORRIDOR_COINS_ID,
    requires: [CORRIDOR_PULSEX_ID, CORRIDOR_COINS_ID],
  },
  {
    id: "e-coins-hex",
    source: CORRIDOR_COINS_ID,
    target: CORRIDOR_HEX_ID,
    requires: [CORRIDOR_COINS_ID, CORRIDOR_HEX_ID],
  },
  {
    id: "e-watch-hex",
    source: CORRIDOR_WATCH_ID,
    target: CORRIDOR_HEX_ID,
    requires: [CORRIDOR_WATCH_ID, CORRIDOR_HEX_ID],
  },
  {
    id: "e-hex-feemap",
    source: CORRIDOR_HEX_ID,
    target: CORRIDOR_FEE_MAP_ID,
    requires: [CORRIDOR_HEX_ID, CORRIDOR_FEE_MAP_ID],
  },
  {
    id: "e-watch-portfolio",
    source: CORRIDOR_WATCH_ID,
    target: CORRIDOR_PORTFOLIO_ID,
    requires: [CORRIDOR_WATCH_ID, CORRIDOR_PORTFOLIO_ID],
  },
  ...shelfEarnCorridorRules(),
  /* Wallet→wallet: Trezor → send → Trezor */
  {
    id: "e-trezor-send",
    source: TREZOR_FROM_ID,
    target: WALLET_SEND_ID,
    requires: [TREZOR_FROM_ID, WALLET_SEND_ID],
  },
  {
    id: "e-send-trezor",
    source: WALLET_SEND_ID,
    target: TREZOR_TO_ID,
    requires: [WALLET_SEND_ID, TREZOR_TO_ID],
  },
  /* No network→PulseX skip-hop — that drew spaghetti over the real corridor. */
];

function ruleToEdge(rule: CorridorEdgeRule): Edge {
  return {
    id: rule.id,
    source: rule.source,
    target: rule.target,
    sourceHandle: "out",
    targetHandle: "in",
    type: "smoothstep",
    animated: false,
    style: { stroke: "#e0b84a", strokeWidth: 3 },
    markerEnd: {
      type: "arrowclosed" as const,
      color: "#e0b84a",
      width: 18,
      height: 18,
    },
  };
}

export function corridorEdgesForDesk(nodeIds: ReadonlySet<string>): Edge[] {
  const hasEth = nodeIds.has(CORRIDOR_ETH_ID);
  const cexBridgeFallbackIds = new Set(
    CEX_EVM_ENTRY_IDS.map((id) => edgeId("bridge", id)),
  );
  const out: Edge[] = [];
  for (const rule of CORRIDOR_EDGE_RULES) {
    /* With Ethereum hop: CEX→ETH→Bridge→Pulse — skip CEX→Bridge short-cuts */
    if (hasEth && cexBridgeFallbackIds.has(rule.id)) continue;
    if (rule.requires.every((id) => nodeIds.has(id))) {
      out.push(ruleToEdge(rule));
    }
  }
  return out;
}

/** Retired auto-wires — drop so tidy doesn't leave spaghetti. */
const RETIRED_CORRIDOR_EDGE_IDS = new Set<string>([
  "e-rpc-pulsex",
  "e-rpc-onramp",
  "e-bridge-pulse-net",
  "e-treasure-send",
  "e-send-treasure",
  "e-send-history",
  "e-from-history",
]);

/** Coast and other Pulse doors used to arrow into the network card. */
function isRetiredRpcHop(id: string): boolean {
  return RETIRED_CORRIDOR_EDGE_IDS.has(id) || id.endsWith("-pulse-net");
}

/**
 * Replace auto corridor edges for what's on the desk.
 * Keeps hand-drawn / non-rule edges.
 */
export function mergeCorridorEdges(
  edges: Edge[],
  nodeIds: ReadonlySet<string>,
): Edge[] {
  const wanted = corridorEdgesForDesk(nodeIds);
  const ruleIds = new Set(CORRIDOR_EDGE_RULES.map((r) => r.id));
  const byId = new Map(edges.map((e) => [e.id, e]));
  const keep = edges.filter(
    (e) =>
      !ruleIds.has(e.id) &&
      !isRetiredRpcHop(e.id) &&
      /* hours-106 — no arrow end on a deleted card; no self-loop */
      e.source !== e.target &&
      nodeIds.has(e.source) &&
      nodeIds.has(e.target),
  );
  const merged = wanted.map((w) => {
    const prev = byId.get(w.id);
    if (!prev) return w;
    if (!nodeIds.has(prev.source) || !nodeIds.has(prev.target)) return w;
    /*
     * hours-103 / 104 — dragged ends stay through tidy and new-card wire.
     * Handles may refresh so the line still meets the cards.
     */
    return {
      ...w,
      source: prev.source,
      target: prev.target,
      data: prev.data,
    };
  });
  return [...keep, ...merged];
}

export function shouldSyncCorridorEdges(modId: string): boolean {
  return CORRIDOR_TRIGGER_MODULE_IDS.has(modId);
}