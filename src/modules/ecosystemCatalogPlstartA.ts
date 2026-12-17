import type { EcosystemItem } from "./ecosystemCatalogTypes";
import { PLSTART_A_DEX_BRIDGES } from "./ecosystemCatalogPlstartADex";
import {
  PLSTART_A_CORE_TOOLS,
  PLSTART_A_DEFI_TOOLS,
} from "./ecosystemCatalogPlstartATools";

/**
 * plstart.me on-chain faces not already in the atlas (part A).
 * Unverified on purpose: visible on the map, not droppable, no fee hop.
 * Duplicates, chats, merch, legends, and bots were removed.
 */
export const ECOSYSTEM_CATALOG_PLSTART_A: EcosystemItem[] = [
  ...PLSTART_A_CORE_TOOLS,
  ...PLSTART_A_DEX_BRIDGES,
  ...PLSTART_A_DEFI_TOOLS,
];
