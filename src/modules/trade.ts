/** L7 Trade — each DEX/agg is its own shelf module. */

export type TradeVenue = {
  id: "pulsex" | "9mm" | "piteas";
  label: string;
  origin: string;
  role: string;
  law: string;
};

export const TRADE_VENUES: TradeVenue[] = [
  {
    id: "pulsex",
    label: "PulseX V2",
    origin: "https://app.pulsex.com",
    role: "primary DEX · V2 Router02",
    law: "in-desk V2 quote + clear-sign · V1 is a separate link, never this router",
  },
  {
    id: "9mm",
    label: "9mm",
    origin: "https://app.9mm.pro",
    role: "alt DEX · V2/V3 quote on desk",
    law: "in-desk quote + V2 clear-sign · V3/LP/limit still external",
  },
  {
    id: "piteas",
    label: "Piteas",
    origin: "https://app.piteas.io",
    role: "aggregator · in-desk quote/sign",
    law: "in-desk sdk quote + clear-sign · site open is optional",
  },
];

export function tradeVenue(id: TradeVenue["id"]): TradeVenue {
  return TRADE_VENUES.find((v) => v.id === id) ?? TRADE_VENUES[0];
}

export function tradeModuleId(venueId: TradeVenue["id"]): string {
  return `trade-${venueId}`;
}

/** RPC quote stamp for Fee Map / Route Opt pull */
export type TradeLastQuote = {
  amountInWei: string;
  amountOutWei: string;
  at: number;
  /** Venue that produced the stamp — Fee Map ignores foreign venues */
  venueId?: TradeVenue["id"];
  /** hours-003 — Piteas execution target until the next quote */
  router?: string;
};
