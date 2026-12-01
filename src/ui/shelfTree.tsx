import {
  SHELF_GROUP_ORDER,
  SHELF_MODULES,
  SHELF_SUBGROUP_ORDER,
  type ModuleDef,
  type ShelfGroup,
  type ShelfSubgroup,
} from "../modules/registry";
import {
  realityBadgeTitle,
  realityForModule,
  type RealityGrade,
} from "../modules/reality";
import type { ShelfRealityFilter } from "./shelfFilters";

export const SHELF_MARK: Record<RealityGrade, string> = {
  live: "L",
  door: "D",
  local: "·",
  down: "×",
  unknown: "?",
};

type SubBucket = { sub: ShelfSubgroup; mods: ModuleDef[] };
export type GroupBucket = { group: ShelfGroup; subs: SubBucket[]; count: number };

export function moduleMatchesFilter(
  m: ModuleDef,
  filter: ShelfRealityFilter,
  onMapOnly: boolean,
  onMap: Set<string>,
  query: string,
): boolean {
  if (onMapOnly && !onMap.has(m.id)) return false;
  if (filter !== "all" && realityForModule(m.id) !== filter) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return m.label.toLowerCase().includes(q) || m.id.toLowerCase().includes(q);
}

export function buildShelfTree(
  filter: ShelfRealityFilter,
  onMapOnly: boolean,
  onMap: Set<string>,
  query: string,
): GroupBucket[] {
  const byGroup = new Map<ShelfGroup, Map<ShelfSubgroup, ModuleDef[]>>();
  for (const g of SHELF_GROUP_ORDER) {
    byGroup.set(g, new Map());
  }
  for (const m of SHELF_MODULES) {
    if (!moduleMatchesFilter(m, filter, onMapOnly, onMap, query)) continue;
    const g = m.group ?? "plan";
    const s = m.subgroup ?? "reference";
    const subMap = byGroup.get(g) ?? new Map();
    byGroup.set(g, subMap);
    const list = subMap.get(s) ?? [];
    list.push(m);
    subMap.set(s, list);
  }

  return SHELF_GROUP_ORDER.map((group) => {
    const subMap = byGroup.get(group) ?? new Map();
    const order = SHELF_SUBGROUP_ORDER[group];
    const subs: SubBucket[] = order
      .map((sub) => {
        const mods = [...(subMap.get(sub) ?? [])].sort((a, b) =>
          a.label.localeCompare(b.label, undefined, { sensitivity: "base" }),
        );
        return { sub, mods };
      })
      .filter((b) => b.mods.length > 0);
    const count = subs.reduce((n, b) => n + b.mods.length, 0);
    return { group, subs, count };
  }).filter((b) => b.count > 0);
}

export function ShelfRow({
  m,
  live,
  kbdFocus,
  rowRef,
  onAdd,
  onRemove,
}: {
  m: ModuleDef;
  live: boolean;
  kbdFocus?: boolean;
  rowRef?: (el: HTMLButtonElement | null) => void;
  onAdd: (mod: ModuleDef) => void;
  onRemove: (id: string) => void;
}) {
  const grade: RealityGrade = realityForModule(m.id);
  const gradeTitle = realityBadgeTitle(m.id, grade);
  return (
    <button
      ref={rowRef}
      type="button"
      className={`shelf-row${live ? " on-map" : ""}${kbdFocus ? " kbd-focus" : ""}`}
      title={`${gradeTitle} · ${m.notes || m.label}`}
      onClick={() => (live ? onRemove(m.id) : onAdd(m))}
    >
      <span className={`shelf-reality r-${grade}`} title={gradeTitle}>
        {SHELF_MARK[grade]}
      </span>
      <span className="shelf-row-label">{m.label}</span>
      <span className="shelf-row-act" aria-hidden>
        {live ? "−" : "+"}
      </span>
    </button>
  );
}
