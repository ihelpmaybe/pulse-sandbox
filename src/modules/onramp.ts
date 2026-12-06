/**
 * L12 / F3 — Fiat on-ramp hop (manual fee legs · deep-link only).
 *
 * ## OnrampNodeData (persisted on React Flow node `.data`)
 *
 * ```ts
 * {
 *   label: string;           // node title, default "On-ramp"
 *   law: string;             // operator hint under the panel
 *   venueId: "coinbase";     // shelf key (extensible later)
 *   venueLabel: string;      // editable display name, default "Coinbase"
 *   origin: string;          // deep-link, default https://www.coinbase.com
 *   feeHop: FeeHop;          // Fee Map reads this — role `onramp`, legs manual
 * }
 * ```
 *
 * `feeHop` follows `src/fees/types.ts` (`FeeHop` / `FeeLeg`).
 * Leg ids are stable: `onramp-spread` (pct/bps), `onramp-fixed` (flatUsd),
 * `onramp-withdrawal` (flatUsd). Fee Map Recalc converts flatUsd → base via
 * corridor `planningPriceUsd` (manual; default $1/unit).
 */

import type { FeeHop, FeeLeg, FeeHopRole } from "../fees/types";

export type OnrampVenueId =
  | "coinbase"
  | "liberty"
  | "0xcoast"
  | "kraken"
  | "rampnow"
  | "changenow"
  | "simpleswap"
  | "rubic"
  | "pulseswap"
  | "pulseswap-bridge"
  | "tokensexpress"
  | "gibs"
  | "peer"
  | "pulseln"
  | "umbra"
  | "pulsegate"
  | "oldglory";

export const ENTRY_DOOR_MODULE = {
  id: "entry-door-shared",
  type: "entry-door" as const,
  label: "Entry door",
  law: "manual fee legs · deep-link venue · no embedded checkout",
} as const;

export type OnrampFeeFields = {
  spreadBps: number;
  fixedUsd: number;
  withdrawalUsd: number;
};

export type RubicCompareProviderStamp = {
  providerType: string;
  destAmount: string;
  percentFee: number | null;
  rank: number;
};

export type OnrampLastQuote = {
  destAmount: string;
  providerType: string;
  percentFee: number | null;
  at: number;
  amountIn?: string;
  destAmountWei?: string;
  /** Rubic quoteAll compare strip (top alts). */
  compareProviders?: RubicCompareProviderStamp[];
  /** Producer venue — Fee Map ignores foreign stamps */
  venueId?: OnrampVenueId;
};

export type OnrampNodeData = {
  walkPack?: import("./walkPack").WalkPackV1;
  label: string;
  law: string;
  venueId: OnrampVenueId;
  venueLabel: string;
  origin: string;
  feeHop: FeeHop;
  /** Live quote stamp (Rubic / others). */
  lastQuote?: OnrampLastQuote | null;
};

export const ONRAMP_MODULE = {
  id: "onramp-coinbase",
  type: "onramp" as const,
  label: "Coinbase",
  law: "bank → Coinbase → withdraw ETH · fee pack only · no checkout in-desk",
} as const;

export const ONRAMP_COINBASE_ORIGIN = "https://www.coinbase.com";

export const ONRAMP_LEG_IDS = {
  spread: "onramp-spread",
  fixed: "onramp-fixed",
  withdrawal: "onramp-withdrawal",
} as const;

/** Lab Profile B (Advanced Intro taker) — planning defaults; preview overrides. */
export const DEFAULT_ONRAMP_FEES: OnrampFeeFields = {
  spreadBps: 90,
  fixedUsd: 0,
  withdrawalUsd: 8,
};

const HOP_ID = "hop-onramp-coinbase";

export function buildOnrampFeeLegs(fees: OnrampFeeFields): FeeLeg[] {
  return [
    {
      id: ONRAMP_LEG_IDS.spread,
      label: "Spread / markup",
      kind: "pct",
      bps: Math.max(0, Math.trunc(fees.spreadBps)),
      source: "manual",
      note: "Advanced: no spread — Simple uses variable preview",
    },
    {
      id: ONRAMP_LEG_IDS.fixed,
      label: "Trade fee",
      kind: "flat",
      flatUsd: Math.max(0, fees.fixedUsd),
      source: "manual",
      note: "Advanced: taker modeled in spread bps when $0",
    },
    {
      id: ONRAMP_LEG_IDS.withdrawal,
      label: "Withdraw ETH to wallet",
      kind: "flat",
      flatUsd: Math.max(0, fees.withdrawalUsd),
      source: "estimate",
      note: "Coinbase → Ethereum address · then OmniBridge · then PulseX",
    },
  ];
}

export function buildOnrampFeeHop(
  venueLabel: string,
  fees: OnrampFeeFields = DEFAULT_ONRAMP_FEES,
  hopId: string = HOP_ID,
  role: FeeHopRole = "onramp",
): FeeHop {
  return {
    id: hopId,
    label: venueLabel,
    role,
    legs: buildOnrampFeeLegs(fees),
  };
}

export function parseOnrampFees(hop: FeeHop): OnrampFeeFields {
  const spread = hop.legs.find((l) => l.id === ONRAMP_LEG_IDS.spread);
  const fixed = hop.legs.find((l) => l.id === ONRAMP_LEG_IDS.fixed);
  const withdrawal = hop.legs.find((l) => l.id === ONRAMP_LEG_IDS.withdrawal);
  return {
    spreadBps: spread?.bps ?? DEFAULT_ONRAMP_FEES.spreadBps,
    fixedUsd: fixed?.flatUsd ?? DEFAULT_ONRAMP_FEES.fixedUsd,
    withdrawalUsd: withdrawal?.flatUsd ?? DEFAULT_ONRAMP_FEES.withdrawalUsd,
  };
}

/** One-line summary for the panel (human USD + bps). */
export function summarizeOnrampPack(
  venueLabel: string,
  fees: OnrampFeeFields,
): string {
  const pct = (fees.spreadBps / 100).toFixed(2);
  return `${venueLabel}: ${pct}% spread · $${fees.fixedUsd.toFixed(2)} trade · $${fees.withdrawalUsd.toFixed(2)} withdraw`;
}

export function defaultOnrampNodeData(): OnrampNodeData {
  const venueLabel = "Coinbase";
  return {
    label: ONRAMP_MODULE.label,
    law: ONRAMP_MODULE.law,
    venueId: "coinbase",
    venueLabel,
    origin: ONRAMP_COINBASE_ORIGIN,
    feeHop: buildOnrampFeeHop(venueLabel),
  };
}

/** Fee Map adapter — returns the hop pack stored on the node. */
export function onrampFeeHopFromData(data: OnrampNodeData): FeeHop {
  return {
    ...data.feeHop,
    label: data.venueLabel,
    role: data.feeHop.role ?? "onramp",
    legs: data.feeHop.legs,
  };
}
