import type { Node } from "@xyflow/react";
import { localAggregateDesk } from "./localAgg";
import { detectRoundTripEntry } from "./roundTripHops";
import { USER_RT_MULTIPLE, USER_RT_NOTIONAL_USD } from "./userRoundTrip";

export function shortHopLabel(label: string): string {
  const t = label.trim();
  /* Prefer short aliases so corridor faces don’t mid-cut (“Pulse Bridge · e…”). */
  const alias: Record<string, string> = {
    "Pulse Bridge": "Omni",
    OmniBridge: "Omni",
    "PulseX (bridged→PLS)": "PulseX",
    "PulseX buy": "PulseX",
    Coinbase: "Coinbase",
    "0xCoast": "Coast",
  };
  const named = alias[t] ?? t;
  /* Keep ProveX · rail face intact on the strip (e.g. ProveX · Zelle). */
  if (/^ProveX\s*·/.test(named)) {
    if (named.length <= 24) return named;
    return `${named.slice(0, 22)}…`;
  }
  if (named.length <= 22) return named;
  return `${named.slice(0, 20)}…`;
}

function provexNeedsRailPick(nodes: Node[]): boolean {
  if (!hasProveX(nodes)) return false;
  const n = nodes.find(
    (x) => x.id === "bridge-provex" || x.type === "provex",
  );
  if (!n) return false;
  const rail = (n.data as { activeRailId?: string | null }).activeRailId;
  return !rail;
}

function hasId(nodes: Node[], id: string): boolean {
  return nodes.some((n) => n.id === id);
}

function hasType(nodes: Node[], type: string): boolean {
  return nodes.some((n) => n.type === type);
}

/** Inbound ETH→Pulse bridge only — ProveX is P2P on-ramp, never bridge-in. */
function bridgeInModuleIds(nodes: Node[]): string[] {
  const ids: string[] = [];
  if (hasId(nodes, "pulse-bridge")) ids.push("pulse-bridge");
  return ids;
}

function hasProveX(nodes: Node[]): boolean {
  return hasId(nodes, "bridge-provex") || hasType(nodes, "provex");
}

function officialBridgeNode(nodes: Node[]): Node | undefined {
  return nodes.find((n) => n.id === "pulse-bridge" || n.type === "bridge");
}

function bridgeShowsOutbound(nodes: Node[]): boolean {
  const b = officialBridgeNode(nodes);
  if (!b || !b.data || typeof b.data !== "object") return false;
  const data = b.data as { bridgeDirection?: string };
  return data.bridgeDirection === "pulse-to-eth";
}

/** Cash-out / outbound cue once buy + DEX compare is on the strip. */
function exitLegNextHop(nodes: Node[]): string | null {
  if (detectRoundTripEntry(nodes) === "empty") return null;
  const agg = localAggregateDesk(nodes);
  if (!(agg.best && agg.best.vs.length > 0)) return null;
  if (!officialBridgeNode(nodes)) {
    return "next · add Pulse Bridge · plan Pulse → ETH (outbound)";
  }
  if (!bridgeShowsOutbound(nodes)) {
    return "next · Pulse Bridge → Pulse → ETH (outbound) · on the door";
  }
  if (
    !hasId(nodes, "onramp-coinbase") &&
    !hasId(nodes, "entry-0xcoast") &&
    !hasType(nodes, "coast")
  ) {
    return "next · plan cash-out door (Coinbase sell or Coast) after bridge";
  }
  return null;
}

/** Exotic capital doors on map that preferred RT scoring ignores. */
function unscoredCapitalLabels(nodes: Node[]): string[] {
  const ids = [
    ["entry-gibs", "Gibs"],
    ["entry-peer", "Peer"],
    ["entry-liberty", "Liberty"],
    ["entry-pulseln", "PulseLN"],
    ["entry-umbra", "Umbra"],
    ["entry-changenow", "ChangeNOW"],
    ["entry-rubic", "Rubic"],
    ["entry-pulseswap", "PulseSwap"],
    ["entry-tokensexpress", "TokensExpress"],
  ] as const;
  const out: string[] = [];
  for (const [id, label] of ids) {
    if (hasId(nodes, id) || (id === "entry-liberty" && hasType(nodes, "liberty"))) {
      out.push(label);
    }
  }
  return out;
}

export function nextHopCue(nodes: Node[], rtFace: string): string | null {
  const agg = localAggregateDesk(nodes);
  const coinbase = hasId(nodes, "onramp-coinbase");
  const coast =
    hasId(nodes, "entry-0xcoast") || hasType(nodes, "coast");
  const bridgeIn = bridgeInModuleIds(nodes);
  const provexOn = hasProveX(nodes);
  const needRail = provexNeedsRailPick(nodes);
  if (coinbase && coast) {
    return "next · drop Coinbase (Coast path scored) or stamp DEX quotes";
  }
  if (coast && !coinbase && bridgeIn.length > 0) {
    return "next · drop bridge-in (Coast already on Pulse) or stamp DEX quotes";
  }
  if (provexOn && agg.onDesk.length > 0 && !agg.best) {
    return needRail
      ? "next · pick rail chip · then Stamp"
      : "next · Stamp all DEX quotes — local agg picks the winner";
  }
  if (coinbase && bridgeIn.length > 0 && !hasId(nodes, "trade-pulsex")) {
    return "next · add PulseX — after bridge you still swap bridged→PLS";
  }
  if (agg.onDesk.length === 1 && !agg.best) {
    return `next · stamp ${agg.onDesk[0]!.label}`;
  }
  if (agg.onDesk.length > 1 && !agg.best) {
    return "next · stamp the swap cards on the desk";
  }
  if (agg.best && agg.best.vs.length === 0 && agg.onDesk.length > 1) {
    return provexOn && needRail
      ? `next · pick rail chip · then stamp vs ${agg.best.label}`
      : `next · stamp the other DEX(es) vs ${agg.best.label}`;
  }
  const ignored = unscoredCapitalLabels(nodes);
  if (
    ignored.length > 0 &&
    (coast || provexOn || coinbase) &&
    (rtFace.includes("Coast") ||
      rtFace.includes("0xCoast") ||
      rtFace.includes("ProveX") ||
      rtFace.includes("Coinbase"))
  ) {
    return `on map not scored · ${ignored.slice(0, 4).join(", ")}${ignored.length > 4 ? "…" : ""} (preferred entry wins)`;
  }
  const exitCue = exitLegNextHop(nodes);
  if (exitCue) return exitCue;
  if (agg.best && agg.best.vs.length > 0) {
    return null;
  }
  if (!coinbase && !coast && !provexOn) {
    return `next · Find path → map a buy · $${USER_RT_NOTIONAL_USD}→${USER_RT_MULTIPLE}×`;
  }
  if (provexOn && agg.onDesk.length === 0) {
    return needRail
      ? "next · pick rail chip · add DEX · then Stamp"
      : "next · add DEX set · stamp quotes after ProveX USDC lands";
  }
  return null;
}