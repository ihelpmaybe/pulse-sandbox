/**
 * Master Pulse ecosystem catalog — atlas + capital-door source of truth.
 * Status honest: confirmed | reported | unverified | dead.
 * wired: deep (custom module) | entry (EntryDef) | atlas (eco-door) | none.
 */
export type {
  EcoGroup,
  EcoInApp,
  EcoStatus,
  EcoWired,
  EcosystemItem,
} from "./ecosystemCatalogTypes";
export { ECO_GROUP_LABELS } from "./ecosystemCatalogTypes";

import type { EcosystemItem } from "./ecosystemCatalogTypes";
import { ECOSYSTEM_CATALOG_DEEP } from "./ecosystemCatalogDeep";
import { ECOSYSTEM_CATALOG_ENTRY } from "./ecosystemCatalogEntry";
import { ECOSYSTEM_CATALOG_LIBERTY } from "./ecosystemCatalogLiberty";
import { ECOSYSTEM_CATALOG_SHELF } from "./ecosystemCatalogShelf";
import { ECOSYSTEM_CATALOG_ATLAS } from "./ecosystemCatalogAtlas";
import { ECOSYSTEM_CATALOG_PLSTART } from "./ecosystemCatalogPlstart";

export const ECOSYSTEM_CATALOG: readonly EcosystemItem[] = [
  ...ECOSYSTEM_CATALOG_DEEP,
  ...ECOSYSTEM_CATALOG_ENTRY,
  ...ECOSYSTEM_CATALOG_LIBERTY,
  ...ECOSYSTEM_CATALOG_SHELF,
  ...ECOSYSTEM_CATALOG_ATLAS,
  ...ECOSYSTEM_CATALOG_PLSTART,
];

export function ecoById(id: string): EcosystemItem | undefined {
  return ECOSYSTEM_CATALOG.find((e) => e.id === id);
}

/** Confirmed/reported capital paths Suggest may Apply — never dead/unverified. */
export function capitalApplyModuleIds(): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const e of ECOSYSTEM_CATALOG) {
    if (!e.capital || !e.moduleId) continue;
    if (e.status === "dead" || e.status === "unverified") continue;
    if (seen.has(e.moduleId)) continue;
    seen.add(e.moduleId);
    ids.push(e.moduleId);
  }
  return ids;
}

export function atlasOnlyItems(): EcosystemItem[] {
  return ECOSYSTEM_CATALOG.filter((e) => e.wired === "atlas");
}