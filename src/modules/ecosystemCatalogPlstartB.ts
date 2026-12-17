import type { EcosystemItem } from "./ecosystemCatalogTypes";
import { PLSTART_B_HEX_FARMS } from "./ecosystemCatalogPlstartBHexFarms";
import { PLSTART_B_PROTOCOLS } from "./ecosystemCatalogPlstartBProtocols";

/**
 * plstart.me on-chain faces not already in the atlas (part B).
 * Unverified on purpose: visible on the map, not droppable, no fee hop.
 * Duplicates, chats, merch, legends, and bots were removed.
 */
export const ECOSYSTEM_CATALOG_PLSTART_B: EcosystemItem[] = [
  ...PLSTART_B_PROTOCOLS,
  ...PLSTART_B_HEX_FARMS,
];
