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

const METRIC_IDS: readonly BubblesMetric[] = [
  "market_cap",
  "change_24h",
  "volume",
];

function isBubblesMetric(v: unknown): v is BubblesMetric {
  return typeof v === "string" && (METRIC_IDS as readonly string[]).includes(v);
}

/** Map retired sizeMode strings into {@link BubblesMetric}. */
export function legacySizeModeToMetric(
  mode: unknown,
): BubblesMetric | undefined {
  if (mode === "mcap") return "market_cap";
  if (mode === "performance") return "change_24h";
  if (mode === "volume") return "volume";
  if (mode === "liquidity") return "market_cap";
  return undefined;
}

/** Accept current metric or legacy sizeMode / bad saves. */
export function coerceBubblesMetric(raw: unknown): BubblesMetric {
  if (isBubblesMetric(raw)) return raw;
  return legacySizeModeToMetric(raw) ?? "market_cap";
}

/** Normalize desk node data — drops legacy window / sizeMode keys. */
export function normalizeBubblesNodeData(
  raw: Record<string, unknown>,
): BubblesNodeData {
  const base = defaultBubblesNodeData();
  const metric = coerceBubblesMetric(
    raw.metric ?? raw.sizeMode ?? raw.size_mode,
  );
  return {
    label: typeof raw.label === "string" ? raw.label : base.label,
    law: typeof raw.law === "string" ? raw.law : base.law,
    metric,
  };
}
