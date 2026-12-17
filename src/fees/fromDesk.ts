/**
 * Pull fee hops from other desk React Flow nodes (read-only scan).
 */
import type { Node } from "@xyflow/react";
import type { BridgeNodeData } from "../BridgeNode";
import {
  BRIDGE_VENUES,
  DEFAULT_BRIDGE_VENUE,
  resolveOfficialBridgeFeePack,
} from "../modules/bridge";
import type { CoastNodeData } from "../CoastNode";
import type { KrakenNodeData } from "../KrakenNode";
import type { LibertyNodeData } from "../modules/liberty";
import { coastFeeHopFromData } from "../modules/coast";
import { krakenFeeHopFromData } from "../modules/kraken";
import type { OnrampNodeData } from "../modules/onramp";
import {
  provexFeeHopFromData,
  provexRailById,
  type ProveXNodeData,
} from "../modules/provex";
import type { TradeNodeData } from "../TradeNode";
import { tradeModuleId } from "../modules/trade";
import type { FeeHop } from "./types";
import { feeHopFromEcoDeskNode } from "../modules/ecoDoor";
import {
  feeMapPlanningTokenFromNodes,
  type FeeMapPlanningToken,
} from "../desk/feeMapNodeRead";
import {
  dexHopFromTradeDeskNode,
  libertyHopFromDesk,
  onrampHopFromDesk,
  summarizeHopPullNotes,
  type HopPullNote,
} from "./livePull";

export type PullFromDeskResult = {
  hops: FeeHop[];
  notes: string[];
  found: boolean;
  /** Per-hop live vs pack provenance */
  pullMeta?: HopPullNote[];
};

export type PullCorridorOpts = {
  /**
   * `default` — PulseX → Piteas → 9mm (corridor A).
   * `alternate` — Piteas → 9mm → PulseX (corridor B).
   */
  dexPreference?: "default" | "alternate";
  /** Explicit DEX venue when >2 DEX on desk (corridor B). */
  dexVenueId?: "pulsex" | "piteas" | "9mm";
};

function cloneHop(hop: FeeHop): FeeHop {
  return {
    ...hop,
    legs: hop.legs.map((leg) => ({ ...leg })),
    liveStamp: hop.liveStamp ? { ...hop.liveStamp } : hop.liveStamp,
  };
}

const DEDICATED_ENTRY_IDS = new Set([
  "entry-liberty",
  "entry-0xcoast",
  "entry-kraken",
]);

function isLibertyDeskNode(node: Node): node is Node<LibertyNodeData, "liberty"> {
  return node.type === "liberty" || node.id === "entry-liberty";
}

function isCoastDeskNode(node: Node): node is Node<CoastNodeData, "coast"> {
  return node.type === "coast" || node.id === "entry-0xcoast";
}

function isKrakenDeskNode(node: Node): node is Node<KrakenNodeData, "kraken"> {
  return node.type === "kraken" || node.id === "entry-kraken";
}

function isEcoDoorDeskNode(node: Node): boolean {
  return node.type === "eco-door" || node.id.startsWith("eco-");
}

function isOnrampDeskNode(node: Node): node is Node<OnrampNodeData, "onramp"> {
  if (DEDICATED_ENTRY_IDS.has(node.id)) return false;
  if (isEcoDoorDeskNode(node)) return false;
  if (node.type === "liberty" || node.type === "coast" || node.type === "kraken") {
    return false;
  }
  if (node.type === "onramp" || node.type === "entry-door") {
    return true;
  }
  if (node.id === "onramp-coinbase") return true;
  if (node.id.startsWith("entry-")) return true;
  const d = (node.data ?? {}) as Partial<OnrampNodeData>;
  return typeof d.feeHop === "object" && d.feeHop !== null && Array.isArray(d.feeHop.legs);
}

function isBridgeDeskNode(node: Node): node is Node<BridgeNodeData, "bridge"> {
  return node.type === "bridge";
}

function isProveXDeskNode(node: Node): node is Node<ProveXNodeData, "provex"> {
  return node.type === "provex" || node.id === "bridge-provex";
}

function isDexTradeNode(node: Node): boolean {
  if (node.id === tradeModuleId("pulsex")) return true;
  if (node.id === tradeModuleId("piteas")) return true;
  if (node.id === tradeModuleId("9mm")) return true;
  if (node.type !== "trade") return false;
  const d = (node.data ?? {}) as Partial<TradeNodeData>;
  return d.venueId === "pulsex" || d.venueId === "piteas" || d.venueId === "9mm";
}

const BRIDGE_PLANNING_TOKEN_NOTE: Record<FeeMapPlanningToken, string> = {
  HEX: "Fee Map HEX (8 dec) · HEX getFee slot",
  USDC: "Fee Map USDC (6 dec) · USDC getFee slot",
  PLS: "Fee Map PLS (18 dec) · default getFee (0x0)",
};

export function bridgeFeeHopFromData(
  data: BridgeNodeData,
  planningToken?: FeeMapPlanningToken,
): FeeHop {
  const venueId = data.venueId || DEFAULT_BRIDGE_VENUE.id;
  const direction = data.bridgeDirection ?? "eth-to-pulse";
  const feePack = resolveOfficialBridgeFeePack(
    direction,
    data.officialFeePacks,
    data.feePack,
  );
  const venue =
    BRIDGE_VENUES.find((v) => v.id === venueId) ?? DEFAULT_BRIDGE_VENUE;
  const dirTag = direction === "pulse-to-eth" ? "out" : "in";
  const protocolLegId =
    direction === "pulse-to-eth"
      ? "official-out-protocol"
      : "official-in-protocol";
  const tokenNote = planningToken
    ? BRIDGE_PLANNING_TOKEN_NOTE[planningToken]
    : null;
  const legs = feePack.legs.map((leg) => {
    if (leg.id !== protocolLegId || !tokenNote) {
      return { ...leg };
    }
    const note = leg.note?.includes("Fee Map")
      ? leg.note
      : [leg.note, tokenNote].filter(Boolean).join(" · ");
    return { ...leg, note };
  });
  const tokenFace = planningToken ? ` · ${planningToken}` : "";
  return {
    id: `hop-bridge-${venueId}-${dirTag}`,
    label: `${venue.label}${tokenFace} · ${direction === "pulse-to-eth" ? "exit" : "entry"}`,
    role: "bridge",
    legs,
  };
}

/** @deprecated Use dexHopFromTradeDeskNode */
export function pulsexFeeHopFromDeskNode(
  node: Node,
): { hop: FeeHop; note: string } {
  const { hop, note } = dexHopFromTradeDeskNode(node);
  return { hop, note: note.detail };
}

function findDexByVenue(
  dexNodes: Node[],
  venueId: "pulsex" | "piteas" | "9mm",
): Node | undefined {
  return dexNodes.find(
    (n) =>
      n.id === tradeModuleId(venueId) ||
      (n.data as Partial<TradeNodeData> | undefined)?.venueId === venueId,
  );
}

function pickDexNode(
  dexNodes: Node[],
  preference: PullCorridorOpts["dexPreference"],
  dexVenueId?: PullCorridorOpts["dexVenueId"],
): Node | undefined {
  if (dexVenueId) {
    return findDexByVenue(dexNodes, dexVenueId) ?? dexNodes[0];
  }
  const pulsex = findDexByVenue(dexNodes, "pulsex");
  const piteas = findDexByVenue(dexNodes, "piteas");
  const nineMm = findDexByVenue(dexNodes, "9mm");
  if (preference === "alternate") {
    return piteas ?? nineMm ?? pulsex ?? dexNodes[0];
  }
  return pulsex ?? piteas ?? nineMm ?? dexNodes[0];
}

/** Scan desk nodes and rebuild corridor hops in onramp → (provex|bridge) → dex order. */
export function pullCorridorHopsFromDesk(
  nodes: Node[],
  opts: PullCorridorOpts = {},
): PullFromDeskResult {
  const notes: string[] = [];
  const pullMeta: HopPullNote[] = [];
  const hops: FeeHop[] = [];

  const liberty = nodes.find(isLibertyDeskNode);
  if (liberty) {
    const pulled = libertyHopFromDesk(liberty.data as LibertyNodeData);
    hops.push(pulled.hop);
    pullMeta.push(pulled.note);
  }

  const coast = nodes.find(isCoastDeskNode);
  if (coast) {
    hops.push(cloneHop(coastFeeHopFromData(coast.data as CoastNodeData)));
    pullMeta.push({
      hopId: "hop-coast",
      kind: "pack",
      detail: "0xCoast · feePack",
    });
  }

  const kraken = nodes.find(isKrakenDeskNode);
  if (kraken) {
    hops.push(cloneHop(krakenFeeHopFromData(kraken.data as KrakenNodeData)));
    pullMeta.push({
      hopId: "hop-kraken",
      kind: "pack",
      detail: "Kraken · feePack",
    });
  }

  let ecoPulled = 0;
  for (const eco of nodes.filter(isEcoDoorDeskNode)) {
    const data = (eco.data ?? {}) as { feeHop?: FeeHop; label?: string; status?: string };
    if (data.status === "dead") {
      notes.push(`Skipped dead eco-door · ${data.label ?? eco.id}`);
      continue;
    }
    const ecoHop = feeHopFromEcoDeskNode(eco);
    if (ecoHop?.legs?.length) {
      hops.push(cloneHop(ecoHop));
      pullMeta.push({
        hopId: ecoHop.id,
        kind: "pack",
        detail: `eco-door · ${data.label ?? eco.id}`,
      });
      ecoPulled += 1;
    } else {
      notes.push(`Eco-door ${eco.id} — no catalog hop (missing catalogId?)`);
    }
  }

  const onramps = nodes.filter(isOnrampDeskNode);
  const seenVenueHop = new Set<string>();
  /** First winning hop label per venue — matches EntryDoorNode dedupe tooltip. */
  const venueWinnerLabel = new Map<string, string>();
  if (onramps.length > 0) {
    for (const onramp of onramps) {
      const data = (onramp.data ?? {}) as OnrampNodeData;
      const dedupeKey = `${data.venueId}:${data.feeHop?.id ?? onramp.id}`;
      if (seenVenueHop.has(dedupeKey)) {
        const kept = venueWinnerLabel.get(data.venueId) ?? "earlier door";
        notes.push(
          `Skipped duplicate pack · ${data.venueLabel} (${data.venueId}) — kept first hop (${kept})`,
        );
        continue;
      }
      if (data.feeHop?.legs?.length) {
        const pulled = onrampHopFromDesk(data);
        hops.push(pulled.hop);
        pullMeta.push(pulled.note);
        seenVenueHop.add(dedupeKey);
        if (!venueWinnerLabel.has(data.venueId)) {
          venueWinnerLabel.set(
            data.venueId,
            pulled.hop.label || data.venueLabel || data.venueId,
          );
        }
      } else {
        notes.push(
          `On-ramp ${onramp.id} present but feeHop has no legs — skipped`,
        );
      }
    }
  }

  if (!liberty && !coast && !kraken && onramps.length === 0 && ecoPulled === 0) {
    notes.push(
      "No entry node (entry-liberty · entry-0xcoast · entry-kraken · onramp-coinbase · entry-door)",
    );
  }

  const provex = nodes.find(isProveXDeskNode);
  const bridge = nodes.find(isBridgeDeskNode);
  if (provex) {
    const provexData = (provex.data ?? {}) as ProveXNodeData;
    if (!provexRailById(provexData.activeRailId)) {
      notes.push(
        "ProveX on desk — pick a rail chip before Fee Map scores this path.",
      );
    } else {
      const provexHop = provexFeeHopFromData(provexData);
      hops.push(cloneHop(provexHop));
      pullMeta.push({
        hopId: "hop-provex",
        kind: "pack",
        /* Hop label already includes rail when selected (ProveX · Zelle). */
        detail: `${provexHop.label} · feePack`,
      });
      if (bridge) {
        notes.push(
          "Bridge node ignored — ProveX P2P leg used instead of token bridge",
        );
      }
    }
  } else if (bridge) {
    const planningToken = feeMapPlanningTokenFromNodes(nodes);
    const bridgeHop = bridgeFeeHopFromData(
      bridge.data as BridgeNodeData,
      planningToken,
    );
    hops.push(cloneHop(bridgeHop));
    pullMeta.push({
      hopId: bridgeHop.id,
      kind: "pack",
      detail: `Pulse bridge · official feePack · ${planningToken}`,
    });
  } else {
    notes.push("No bridge or ProveX node on desk");
  }

  const dexNodes = nodes.filter(isDexTradeNode);
  const dexPick = pickDexNode(dexNodes, opts.dexPreference, opts.dexVenueId);
  if (dexPick) {
    const pulled = dexHopFromTradeDeskNode(dexPick);
    hops.push(pulled.hop);
    pullMeta.push(pulled.note);
    if (dexNodes.length > 1) {
      notes.push(
        `Multiple DEX nodes — pulled ${pulled.hop.label} (${pulled.note.kind})`,
      );
    }
  } else {
    notes.push("No PulseX / Piteas / 9mm trade node");
  }

  notes.push(...summarizeHopPullNotes(pullMeta));

  const found = hops.length > 0;
  if (!found) {
    notes.unshift(
      "Nothing pulled — add on-ramp, bridge or ProveX, or PulseX nodes to the desk",
    );
  }

  return { hops, notes, found, pullMeta };
}

/** Build a full corridor from desk pull (Route optimizer / Fee Map). */
export function corridorFromDeskPull(
  nodes: Node[],
  id = "corridor-desk-pull",
  label = "Desk pull",
  opts?: PullCorridorOpts,
) {
  const pulled = pullCorridorHopsFromDesk(nodes, opts);
  return { corridor: { id, label, hops: pulled.hops }, pulled };
}