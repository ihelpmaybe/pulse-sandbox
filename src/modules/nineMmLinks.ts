/**
 * 9mm ecosystem deep-links — wrap their apps, don't invent LP/limit engines.
 * claim_grade: known hosts from product pages 2026-11-28
 */

export const NINE_MM_SWAP = "https://app.9mm.pro/" as const;
export const NINE_MM_POSITIONS = "https://app.9mm.pro/positions" as const;
/** LP limit/stop bot for 9mm Pro V3 positions — not a swap limit book. */
export const NINE_MM_LP_LIMITS = "https://pulselimit.com/" as const;
export const NINE_MM_DOCS =
  "https://9mm-pro.gitbook.io/9mm-pro/overview/key-features-of-the-9mm-ecosystem" as const;

export type NineMmLink = {
  id: string;
  label: string;
  href: string;
  /** One-line face hint */
  hint: string;
};

export const NINE_MM_DESK_LINKS: readonly NineMmLink[] = [
  {
    id: "swap",
    label: "Open swap",
    href: NINE_MM_SWAP,
    hint: "V2/V3 swap on 9mm",
  },
  {
    id: "positions",
    label: "LP / Positions",
    href: NINE_MM_POSITIONS,
    hint: "Add or manage 9mm liquidity",
  },
  {
    id: "lp-limits",
    label: "LP limit orders",
    href: NINE_MM_LP_LIMITS,
    hint: "Auto close 9mm LP at a price (PulseLimit)",
  },
] as const;
