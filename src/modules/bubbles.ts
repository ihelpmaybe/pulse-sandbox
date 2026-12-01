/** Crypto Bubbles — Pulse board (PCS-shaped). Read-only. */

export const BUBBLES_MODULE = {
  id: "pulse-bubbles",
  type: "bubbles" as const,
  label: "Bubbles",
  law: "Drag to explore · double-click to pop · public pools",
} as const;

/** Size metric — same control set as pulsechainstats.com/bubbles. */
export type BubblesMetric = "market_cap" | "change_24h" | "volume";

export type BubblesNodeData = {
  label: string;
  law: string;
  metric: BubblesMetric;
};

export function defaultBubblesNodeData(): BubblesNodeData {
  return {
    label: BUBBLES_MODULE.label,
    law: BUBBLES_MODULE.law,
    metric: "market_cap",
  };
}

/** @deprecated kept for old desk saves — map into metric */
export type BubblesWindow = "h1" | "h6" | "h24";
export type BubblesSizeMode = "performance" | "mcap" | "volume" | "liquidity";
