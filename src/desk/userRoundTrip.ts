/**
 * Average-user round trip the desk exists to solve:
 * bank → Coinbase → withdraw ETH → OmniBridge → PulseX (bridged→PLS)
 * → exit multiple → DEX sell → bridge out → CEX sell.
 * Fee Map strip + Suggest opt score this loop — not a chat brief.
 */
import type { Node } from "@xyflow/react";
import { DEFAULT_ONRAMP_FEES } from "../modules/onramp";
import type { FeeHop, FeeLeg } from "../fees/types";
import {
  detectRoundTripEntry,
  hopsForUserRoundTrip,
} from "./roundTripHops";

/** Planning defaults for the average walk. */
export const USER_RT_NOTIONAL_USD = 100;
export const USER_RT_MULTIPLE = 10;
/** PulseX V2-ish pool when no live stamp. */
export const USER_RT_DEX_BPS = 30;
/** OmniBridge Pulse→ETH pack. */
export const USER_RT_BRIDGE_OUT_BPS = 30;

export type RoundTripScore = {
  /** Dollars left after fees at the multiple (planning). */
  keepUsd: number;
  /** Ideal multiple with zero fees. */
  idealUsd: number;
  /** ideal − keep */
  dragUsd: number;
  /** Short face for the strip. */
  face: string;
  title: string;
  /** Entry style detected on desk. */
  entry: "coinbase+bridge" | "coast" | "provex" | "mixed" | "other" | "empty";
  /** Preferred corridor hops used for the score (one entry path). */
  hops: FeeHop[];
};

function legBps(leg: FeeLeg): number {
  if (leg.kind !== "pct" && leg.kind !== "slippage") return 0;
  return typeof leg.bps === "number" && Number.isFinite(leg.bps) ? leg.bps : 0;
}

function legFlatUsd(leg: FeeLeg): number {
  if (leg.kind !== "flat" || leg.flatUsd === undefined) return 0;
  return Number.isFinite(leg.flatUsd) ? Math.max(0, leg.flatUsd) : 0;
}

function applyHop(n: number, hop: FeeHop): number {
  let x = n;
  for (const leg of hop.legs) {
    const bps = legBps(leg);
    if (bps > 0) x *= 1 - bps / 10_000;
    x -= legFlatUsd(leg);
  }
  return Math.max(0, x);
}

function applyBps(n: number, bps: number): number {
  return Math.max(0, n * (1 - bps / 10_000));
}

function hasId(nodes: Node[], id: string): boolean {
  return nodes.some((n) => n.id === id);
}

/**
 * Score the average-user cash round trip from whatever is on the desk.
 * Missing DEX / exit legs use planning defaults so the strip always answers
 * “what did fees do to my $100 → 10×?”
 */
export function scoreUserRoundTrip(
  nodes: Node[],
  notionalUsd = USER_RT_NOTIONAL_USD,
  multiple = USER_RT_MULTIPLE,
): RoundTripScore {
  const idealUsd = notionalUsd * multiple;
  const preferred = hopsForUserRoundTrip(nodes);
  const entry = preferred.entry;
  const hops = preferred.hops;

  let n = notionalUsd;
  const steps: string[] = [`$${notionalUsd} in`];

  if (hops.length > 0) {
    for (const hop of hops) {
      const before = n;
      n = applyHop(n, hop);
      steps.push(`${hop.label}: $${before.toFixed(2)}→$${n.toFixed(2)}`);
    }
  } else {
    /* Empty desk — still show Coinbase-shaped default so Suggest opt has a baseline */
    n = applyBps(n, DEFAULT_ONRAMP_FEES.spreadBps);
    n -= DEFAULT_ONRAMP_FEES.withdrawalUsd;
    steps.push(`default Coinbase pack → $${n.toFixed(2)}`);
  }

  for (const note of preferred.notes.slice(0, 2)) {
    steps.push(`note · ${note}`);
  }

  /* If desk already pulled a DEX hop, don't double-apply buy; else assume PulseX buy */
  const hasDex = hops.some((h) => h.role === "dex");
  if (!hasDex) {
    n = applyBps(n, USER_RT_DEX_BPS);
    steps.push(`PulseX buy ~${USER_RT_DEX_BPS} bps → $${n.toFixed(2)}`);
  }

  n *= multiple;
  steps.push(`${multiple}× → $${n.toFixed(2)}`);

  n = applyBps(n, USER_RT_DEX_BPS);
  steps.push(`PulseX sell ~${USER_RT_DEX_BPS} bps → $${n.toFixed(2)}`);

  n = applyBps(n, USER_RT_BRIDGE_OUT_BPS);
  steps.push(`bridge out ~${USER_RT_BRIDGE_OUT_BPS} bps → $${n.toFixed(2)}`);

  /* Cash-out CEX sell — reuse Coinbase spread when that door is on the desk */
  const sellBps = hasId(nodes, "onramp-coinbase")
    ? DEFAULT_ONRAMP_FEES.spreadBps
    : DEFAULT_ONRAMP_FEES.spreadBps;
  n = applyBps(n, sellBps);
  steps.push(`CEX sell ~${sellBps} bps → $${n.toFixed(2)}`);

  const keepUsd = n;
  const dragUsd = Math.max(0, idealUsd - keepUsd);
  const face = `$${notionalUsd}→${multiple}× · keep ~$${keepUsd.toFixed(0)} · fees ~$${dragUsd.toFixed(0)}`;
  const title = [
    "Average-user round trip (planning packs)",
    "buy → bridge? → DEX → multiple → DEX → bridge out → CEX",
    ...steps,
    "ETH gas not deducted — re-quote live before size",
  ].join("\n");

  return { keepUsd, idealUsd, dragUsd, face, title, entry, hops };
}

/** Coast-shaped entry for the same round trip (no $8 withdraw, no bridge-in). */
export function scoreCoastRoundTrip(
  notionalUsd = USER_RT_NOTIONAL_USD,
  multiple = USER_RT_MULTIPLE,
): RoundTripScore {
  let n = notionalUsd;
  n = applyBps(n, 100); /* Coast ~1% */
  n = applyBps(n, USER_RT_DEX_BPS);
  n *= multiple;
  n = applyBps(n, USER_RT_DEX_BPS);
  n = applyBps(n, USER_RT_BRIDGE_OUT_BPS);
  n = applyBps(n, DEFAULT_ONRAMP_FEES.spreadBps);
  const idealUsd = notionalUsd * multiple;
  const keepUsd = n;
  const dragUsd = Math.max(0, idealUsd - keepUsd);
  return {
    keepUsd,
    idealUsd,
    dragUsd,
    face: `Coast path · keep ~$${keepUsd.toFixed(0)} · fees ~$${dragUsd.toFixed(0)}`,
    title: "Pulse-native entry (~1%) · skip ETH bridge in + Coinbase withdraw",
    entry: "coast",
    hops: [],
  };
}

export { detectRoundTripEntry };
