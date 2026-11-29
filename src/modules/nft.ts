/** Pulse NFT markets — deep-link only. No Seaport/storefront rebuild. */

export type NftVenue = {
  id: "mintra" | "hextoys";
  label: string;
  origin: string;
  role: string;
};

export const NFT_VENUES: NftVenue[] = [
  {
    id: "mintra",
    label: "Mintra",
    origin: "https://app.mintra.ai",
    role: "primary NFT market · launchpad",
  },
  {
    id: "hextoys",
    label: "Hex-Toys",
    origin: "https://marketplace.hex.toys",
    role: "alt NFT market · deep-link",
  },
];

export const DEFAULT_NFT_VENUE = NFT_VENUES[0];

export const PULSE_NFT = {
  id: "pulse-nft",
  type: "nft" as const,
  label: "NFT",
  law: "door deep-link · no bag API · bag via portfolio+explorer",
} as const;
