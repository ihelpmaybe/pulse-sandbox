/**
 * Read helpers for optional Fee Map node data (advanced / import desks).
 * Kept out of FeeStripHint so strip HMR cannot drop these exports mid-edit.
 * Default planning notional lives on the top-bar Fee Map (not a canvas module).
 * Keep "100" in sync with USER_RT_NOTIONAL_USD (avoid import cycle).
 */

/**
 * Human amount for pack pct math.
 * Prefers advanced fee-map node when present; else top-bar $100→10× planning notional.
 * `""` only when fee-map node exists but amountIn is empty/invalid.
 */
export function feeMapAmountInFromNodes(
  nodes: { type?: string; data?: unknown }[],
): string | null {
  let hasFeeMap = false;
  for (const n of nodes) {
    if (n.type !== "fee-map") continue;
    hasFeeMap = true;
    const data = n.data as { corridor?: { amountInHuman?: string } } | undefined;
    const human = data?.corridor?.amountInHuman?.trim();
    if (human) return human;
  }
  if (hasFeeMap) return "";
  /* Top-bar Fee Map era — no canvas module required */
  return "100";
}

/** Fee Map corridor decimals → planning token (OmniBridge per-token getFee). */
export type FeeMapPlanningToken = "HEX" | "USDC" | "PLS";

export function feeMapPlanningTokenFromNodes(
  nodes: { type?: string; data?: unknown }[],
): FeeMapPlanningToken {
  for (const n of nodes) {
    if (n.type !== "fee-map") continue;
    const data = n.data as { corridor?: { amountInDecimals?: number } } | undefined;
    const decimals = data?.corridor?.amountInDecimals ?? 18;
    if (decimals === 8) return "HEX";
    if (decimals === 6) return "USDC";
    return "PLS";
  }
  return "PLS";
}
