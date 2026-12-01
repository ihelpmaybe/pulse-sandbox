/**
 * 0xCoast — quote API dig (read-only notes for desk).
 *
 * No public or partner quote endpoint found (2026-11-28).
 * - Marketing: https://0xcoast.com/contact mentions dApp on-ramp integration — no published API.
 * - App same-origin routes (/api/portfolio/snapshot, /api/north-one/*) require Firebase session.
 * - `api.0xcoast.com` does not resolve.
 *
 * Desk stays door + manual fee pack until a documented read quote exists.
 */

export const COAST_APP_ORIGIN = "https://app.0xcoast.com" as const;

/** Documented session-gated app routes (not partner quote APIs). */
export const COAST_SESSION_API_HINTS = [
  "/api/portfolio/snapshot",
  "/api/north-one/bank-accounts",
] as const;

export const COAST_QUOTE_KILL_IF =
  "Coast publishes a partner/public buy quote API usable without Firebase user session, or documents anonymous fee preview." as const;

/** Face until a verified CST / buy-router eth_call target is pinned in lab. */
export const COAST_CST_KILL_IF =
  "CST / buy-router contract still unpinned — stay door · no on-chain fee read" as const;