/**
 * Portfolio / watcher faces — ours local + deep-link peers from landscape bake-off.
 * Only hosts with filed/known URLs (no invented PLSFolio/PulseCoinList hosts).
 */

export type PortfolioVenue = {
  id: string;
  label: string;
  origin: string;
  role: string;
  kind: "local" | "remote";
  /**
   * Optional deep-link with `{address}` — opens bag in that face when attached.
   * claim_grade: guessed when not verified against live query schema.
   */
  addressUrl?: string;
};

export const PORTFOLIO_VENUES: PortfolioVenue[] = [
  {
    id: "ours",
    label: "Ours",
    origin: "http://127.0.0.1:3131",
    role: "pulse-portfolio · local bag truth",
    kind: "local",
    addressUrl: "http://127.0.0.1:3131/?address={address}",
  },
  {
    id: "blubox",
    label: "BluBox",
    origin: "https://blubox.watch",
    role: "trust / Show Work · deep-link",
    kind: "remote",
  },
  {
    id: "lume",
    label: "Lume",
    origin: "https://lume.website",
    role: "local-shell peer · deep-link",
    kind: "remote",
  },
  {
    id: "stats",
    label: "PulseStats",
    origin: "https://www.pulsechainstats.com",
    role: "ecosystem + portfolio · deep-link",
    kind: "remote",
  },
  {
    id: "pulsecoinlist",
    label: "PulseCoinList",
    origin: "https://pulsecoinlist.com/portfolio",
    role: "holdings · LP · farms · Portfolio ID",
    kind: "remote",
    addressUrl: "https://pulsecoinlist.com/portfolio?address={address}",
  },
  {
    id: "plsfolio",
    label: "PLSFolio",
    origin: "https://plsfolio.com",
    role: "address-book portfolio · deep-link",
    kind: "remote",
  },
  {
    id: "plsfolio-pro",
    label: "PLSFolio PRO",
    origin: "https://pro.plsfolio.com",
    role: "paid folio face · deep-link",
    kind: "remote",
  },
  {
    id: "plsy",
    label: "PLSY",
    origin: "https://plsy.com",
    role: "wallet report / intel · deep-link",
    kind: "remote",
    addressUrl: "https://plsy.com/w?address={address}",
  },
  {
    id: "hexbonds",
    label: "HexBonds",
    origin: "https://hexbonds.com",
    role: "stake ladder / research · deep-link",
    kind: "remote",
  },
  {
    id: "hexcalc",
    label: "HexCalc",
    origin: "https://hexcalc.net",
    role: "HEX calc / analytics · deep-link",
    kind: "remote",
  },
  {
    id: "scanner369",
    label: "369 Scanner",
    origin: "https://369scanner.com",
    role: "HEX scanner · deep-link",
    kind: "remote",
  },
  {
    id: "pls369",
    label: "PLS369 tokens",
    origin: "https://tokens.pls369.com",
    role: "tokenlist / tracker · deep-link",
    kind: "remote",
  },
  {
    id: "pulsetickers",
    label: "PulseTickers",
    origin: "https://pulsetickers.com",
    role: "analytics · deep-link",
    kind: "remote",
  },
  {
    id: "scan",
    label: "PulseScan",
    origin: "https://scan.pulsechain.com",
    role: "explorer address · deep-link",
    kind: "remote",
    addressUrl: "https://scan.pulsechain.com/address/{address}",
  },
];

export const DEFAULT_PORTFOLIO_VENUE = PORTFOLIO_VENUES[0]!;

export const PULSE_PORTFOLIO = {
  id: "pulse-portfolio",
  type: "portfolio" as const,
  label: "My bag",
  law: "Core balances via desk network · deep scan (:3131) optional · peers under Open in…",
} as const;

export function portfolioVenueById(id: string): PortfolioVenue {
  return PORTFOLIO_VENUES.find((v) => v.id === id) ?? DEFAULT_PORTFOLIO_VENUE;
}

/** Watcher / Portfolio attach — remember last venue for this browser tab session. */
const PORTFOLIO_VENUE_SS_KEY = "pulse-desk-portfolio-venue";

export function readLastPortfolioVenueId(): string {
  try {
    const raw =
      sessionStorage.getItem(PORTFOLIO_VENUE_SS_KEY)?.trim() ??
      localStorage.getItem(PORTFOLIO_VENUE_SS_KEY)?.trim();
    if (raw && PORTFOLIO_VENUES.some((v) => v.id === raw)) return raw;
  } catch {
    /* ignore */
  }
  return DEFAULT_PORTFOLIO_VENUE.id;
}

export function writeLastPortfolioVenueId(id: string): void {
  if (!PORTFOLIO_VENUES.some((v) => v.id === id)) return;
  try {
    sessionStorage.setItem(PORTFOLIO_VENUE_SS_KEY, id);
  } catch {
    /* ignore */
  }
}

/** Open venue; stamp address into template when available. */
export function portfolioOpenUrl(
  venue: PortfolioVenue,
  address?: string | null,
): string {
  const addr = address?.trim();
  if (addr && /^0x[a-fA-F0-9]{40}$/.test(addr) && venue.addressUrl) {
    return venue.addressUrl.replaceAll("{address}", addr);
  }
  return venue.origin;
}
