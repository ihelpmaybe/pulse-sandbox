import type { EcosystemItem } from "./ecosystemCatalogTypes";
import { ECOSYSTEM_CATALOG_PLSTART_A } from "./ecosystemCatalogPlstartA";
import { ECOSYSTEM_CATALOG_PLSTART_B } from "./ecosystemCatalogPlstartB";

/**
 * plstart.me on-chain faces not already in the atlas.
 * Unverified on purpose: visible on the map, not droppable, no fee hop.
 * Duplicates, chats, merch, legends, and bots were removed.
 */

export const ECOSYSTEM_CATALOG_PLSTART: EcosystemItem[] = [
  ...ECOSYSTEM_CATALOG_PLSTART_A,
  ...ECOSYSTEM_CATALOG_PLSTART_B,
];
