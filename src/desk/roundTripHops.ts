/**
 * Prefer one average-user entry corridor when multiple buy doors sit on the desk.
 * Coast lands on Pulse — do not also tally Coinbase withdraw + ETH→Pulse bridge-in.
 */
import type { Node } from "@xyflow/react";
import type { FeeHop } from "../fees/types";
import { pullCorridorHopsFromDesk } from "../fees/fromDesk";
import {
  catalogIdFromEcoDeskNode,
  feeHopFromEcoDeskNode,
} from "../modules/ecoDoor";
import { ecoById } from "../modules/ecosystemCatalog";

export type RoundTripEntry =
  | "coinbase+bridge"
  | "coast"
  | "provex"
  | "mixed"
  | "other"
  | "empty";

function hasId(nodes: Node[], id: string): boolean {
  return nodes.some((n) => n.id === id);
}

function hasType(nodes: Node[], type: string): boolean {
  return nodes.some((n) => n.type === type);
}

function hasProveX(nodes: Node[]): boolean {
  return hasId(nodes, "bridge-provex") || hasType(nodes, "provex");
}

function hasEcoCapitalOnDesk(nodes: Node[]): boolean {
  for (const n of nodes) {
    if (n.type !== "eco-door" && !n.id.startsWith("eco-")) continue;
    const hop = feeHopFromEcoDeskNode(n);
    if (hop?.role === "onramp") return true;
    const catalogId = catalogIdFromEcoDeskNode(n);
    const item = catalogId ? ecoById(catalogId) : undefined;
    if (
      item &&
      (item.group === "fiat" ||
        item.group === "cex" ||
        item.group === "p2p")
    ) {
      return true;
    }
  }
  return false;
}

function hasCapitalEntry(nodes: Node[]): boolean {
  if (hasId(nodes, "onramp-coinbase")) return true;
  if (hasId(nodes, "entry-0xcoast") || hasType(nodes, "coast")) return true;
  if (hasType(nodes, "liberty") || hasId(nodes, "entry-liberty")) return true;
  if (hasType(nodes, "kraken") || hasId(nodes, "entry-kraken")) return true;
  if (hasProveX(nodes)) return true;
  if (hasType(nodes, "entry-door")) return true;
  if (nodes.some((n) => n.id.startsWith("entry-"))) return true;
  if (hasEcoCapitalOnDesk(nodes)) return true;
  return false;
}

export function detectRoundTripEntry(nodes: Node[]): RoundTripEntry {
  const coinbase = hasId(nodes, "onramp-coinbase");
  const coast = hasId(nodes, "entry-0xcoast") || hasType(nodes, "coast");
  const provex = hasProveX(nodes);
  const bridge = hasType(nodes, "bridge");
  if (!coinbase && !coast && !provex && !bridge && !hasCapitalEntry(nodes)) {
    return "empty";
  }
  /* Prefer single clear entry — Coast / ProveX over stacked CEX+bridge */
  if (coast && coinbase) return "mixed";
  if (coast && !coinbase) return "coast";
  if (provex && !coinbase && !coast) return "provex";
  if (provex && (coinbase || coast)) return "mixed";
  if (coinbase && bridge) return "coinbase+bridge";
  if (coinbase) return "coinbase+bridge";
  if (hasCapitalEntry(nodes) || bridge) return "other";
  return "empty";
}

function isProveXHop(hop: FeeHop): boolean {
  const id = hop.id.toLowerCase();
  const label = hop.label.toLowerCase();
  return id.includes("provex") || label.includes("provex");
}

function isCoastHop(hop: FeeHop): boolean {
  const id = hop.id.toLowerCase();
  const label = hop.label.toLowerCase();
  return id.includes("coast") || label.includes("coast");
}

function isBridgeInHop(hop: FeeHop): boolean {
  if (hop.role !== "bridge") return false;
  const id = hop.id.toLowerCase();
  const label = hop.label.toLowerCase();
  if (id.includes("-out") || label.includes("exit")) return false;
  /* Desk official bridge defaults to eth→pulse inbound */
  return true;
}

/**
 * Hops for $100→10× Fee Map scoring — one entry path, not every door stacked.
 */
export function hopsForUserRoundTrip(nodes: Node[]): {
  hops: FeeHop[];
  entry: RoundTripEntry;
  notes: string[];
} {
  const entry = detectRoundTripEntry(nodes);
  const pulled = pullCorridorHopsFromDesk(nodes);
  const notes = [...pulled.notes];

  if (entry === "coast" || (entry === "mixed" && pulled.hops.some(isCoastHop))) {
    const filtered = pulled.hops.filter((h) => {
      if (isCoastHop(h)) return true;
      if (isProveXHop(h)) return false;
      if (h.role === "onramp") return false;
      if (isBridgeInHop(h)) return false;
      return true;
    });
    if (entry === "mixed") {
      notes.unshift(
        "Mixed doors — scoring Coast path (skip Coinbase + ProveX + bridge-in). Drop extras for a clean map.",
      );
    } else if (pulled.hops.some(isBridgeInHop)) {
      notes.unshift(
        "Coast on Pulse — bridge-in skipped for round-trip score (exit still planned).",
      );
    }
    return { hops: filtered, entry, notes };
  }

  if (entry === "provex" || (entry === "mixed" && pulled.hops.some(isProveXHop))) {
    const filtered = pulled.hops.filter((h) => {
      if (isProveXHop(h)) return true;
      if (isCoastHop(h)) return false;
      if (h.role === "onramp") return false;
      if (isBridgeInHop(h)) return false;
      return true;
    });
    notes.unshift(
      "ProveX path — Pulse USDC via P2P rails (2% protocol). No ETH bridge-in. Peer ≠ ProveX.",
    );
    return { hops: filtered, entry: entry === "mixed" ? "mixed" : "provex", notes };
  }

  if (entry === "coinbase+bridge") {
    notes.unshift(
      "Average path: bank → Coinbase → withdraw ETH → OmniBridge (ETH→Pulse) → PulseX (bridged→PLS).",
    );
  }

  return { hops: pulled.hops, entry, notes };
}
