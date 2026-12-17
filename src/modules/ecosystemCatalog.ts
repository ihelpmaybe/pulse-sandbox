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

import type { EcoStatus, EcosystemItem } from "./ecosystemCatalogTypes";
import { ECO_STATUSES } from "./ecosystemCatalogTypes";
import type { ShelfModuleRow } from "./registryTypes";
import { moduleAuditIssues } from "./moduleAudit";
import { ECOSYSTEM_CATALOG_DEEP } from "./ecosystemCatalogDeep";
import { ECOSYSTEM_CATALOG_ENTRY } from "./ecosystemCatalogEntry";
import { ECOSYSTEM_CATALOG_LIBERTY } from "./ecosystemCatalogLiberty";
import { ECOSYSTEM_CATALOG_SHELF } from "./ecosystemCatalogShelf";
import { ECOSYSTEM_CATALOG_ATLAS } from "./ecosystemCatalogAtlas";
import { ECOSYSTEM_CATALOG_PLSTART } from "./ecosystemCatalogPlstart";
import { SHELF_PRODUCT_DOORS } from "./shelfProductDoors";

const SHELF_PINNED_CATALOG_IDS = new Set(
  SHELF_PRODUCT_DOORS.map((door) => door.catalogId),
);

/** Shelf-pinned atlas rows drop as `eco-${catalogId}`, not deep `moduleId`. */
export function isShelfPinnedCatalogId(catalogId: string): boolean {
  return SHELF_PINNED_CATALOG_IDS.has(catalogId);
}

/** Desk node id for atlas on-map checks and eco-door drops. */
export function atlasDeskModuleId(item: EcosystemItem): string {
  if (SHELF_PINNED_CATALOG_IDS.has(item.id)) {
    return `eco-${item.id}`;
  }
  if ((item.wired === "deep" || item.wired === "entry") && item.moduleId) {
    return item.moduleId;
  }
  return `eco-${item.id}`;
}

export const ECOSYSTEM_CATALOG: readonly EcosystemItem[] = [
  ...ECOSYSTEM_CATALOG_DEEP,
  ...ECOSYSTEM_CATALOG_ENTRY,
  ...ECOSYSTEM_CATALOG_LIBERTY,
  ...ECOSYSTEM_CATALOG_SHELF,
  ...ECOSYSTEM_CATALOG_ATLAS,
  ...ECOSYSTEM_CATALOG_PLSTART,
];

const ECOSYSTEM_BY_ID = new Map<string, EcosystemItem>();
for (const item of ECOSYSTEM_CATALOG) {
  if (!ECOSYSTEM_BY_ID.has(item.id)) {
    ECOSYSTEM_BY_ID.set(item.id, item);
  }
}

export function ecoById(id: string): EcosystemItem | undefined {
  return ECOSYSTEM_BY_ID.get(id);
}

const ECO_STATUS_SET = new Set<string>(ECO_STATUSES);

/** Confirmed / reported / unverified / dead counts across the merged catalog. */
export function catalogStatusCounts(): Record<EcoStatus, number> {
  const counts = Object.fromEntries(
    ECO_STATUSES.map((s) => [s, 0]),
  ) as Record<EcoStatus, number>;
  for (const row of ECOSYSTEM_CATALOG) {
    if (ECO_STATUS_SET.has(row.status)) counts[row.status] += 1;
  }
  return counts;
}

export function capitalReviewStatus(item: EcosystemItem, registry: readonly ShelfModuleRow[]) {
  if (item.status === "dead") return "dead";
  const moduleId = item.moduleId ?? `eco-${item.id}`;
  const module = registry.find(entry => entry.id === moduleId);
  if (module?.atlasStatus === "dead") return "dead";
  if (!item.capital) return item.status;
  if (!module || module.atlasStatus === "unverified" || moduleAuditIssues(module, registry).length) {
    return "unverified";
  }
  return module.atlasStatus === "reported" && item.status === "confirmed" ? "reported" : item.status;
}

export function isCapitalSuggestion(item: EcosystemItem, registry: readonly ShelfModuleRow[]): item is EcosystemItem & { moduleId: string } {
  const status = capitalReviewStatus(item, registry);
  return Boolean(item.capital && item.moduleId) &&
    (status === "confirmed" || status === "reported");
}

/** Confirmed/reported capital paths Suggest may Apply — never dead/unverified. */
export function capitalApplyModuleIds(registry: readonly ShelfModuleRow[]): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const e of ECOSYSTEM_CATALOG) {
    if (!isCapitalSuggestion(e, registry)) continue;
    if (seen.has(e.moduleId)) continue;
    seen.add(e.moduleId);
    ids.push(e.moduleId);
  }
  return ids;
}

export function atlasOnlyItems(): EcosystemItem[] {
  return ECOSYSTEM_CATALOG.filter((e) => e.wired === "atlas");
}

export function canReviewDoorIntegration(item: EcosystemItem, status = item.status): boolean {
  return item.inApp === "door" && item.wired !== "deep" && status !== "dead";
}
