/**
 * ProveX payment-app entry doors (rails).
 * Same product + 2% protocol fee for every rail — app/bank fees are external.
 * Docs: https://docs.provex.com/users/fees · on-ramp note 2026-11-24
 */

export type ProveXRailId =
  | "zelle"
  | "venmo"
  | "cashapp"
  | "revolut"
  | "wise"
  | "monzo"
  | "mercado";

export type ProveXRail = {
  id: ProveXRailId;
  label: string;
  /** Short strip face */
  face: string;
  /** External app/bank fee note — not in ProveX pack */
  appFeeNote: string;
};

/** All ProveX fiat entry doors operators actually use. */
export const PROVEX_RAILS: readonly ProveXRail[] = [
  {
    id: "zelle",
    label: "Zelle",
    face: "Zelle → ProveX USDC",
    appFeeNote: "bank/Zelle fees outside ProveX",
  },
  {
    id: "venmo",
    label: "Venmo",
    face: "Venmo → ProveX USDC",
    appFeeNote: "Venmo fees outside ProveX",
  },
  {
    id: "cashapp",
    label: "Cash App",
    face: "Cash App → ProveX USDC",
    appFeeNote: "Cash App fees outside ProveX",
  },
  {
    id: "revolut",
    label: "Revolut",
    face: "Revolut → ProveX USDC",
    appFeeNote: "Revolut fees outside ProveX",
  },
  {
    id: "wise",
    label: "Wise",
    face: "Wise → ProveX USDC",
    appFeeNote: "Wise fees outside ProveX",
  },
  {
    id: "monzo",
    label: "Monzo",
    face: "Monzo → ProveX USDC",
    appFeeNote: "Monzo fees outside ProveX",
  },
  {
    id: "mercado",
    label: "Mercado Pago",
    face: "Mercado → ProveX USDC",
    appFeeNote: "Mercado fees outside ProveX",
  },
] as const;

export function provexRailById(id: string | null | undefined): ProveXRail | undefined {
  if (!id) return undefined;
  return PROVEX_RAILS.find((r) => r.id === id);
}
