import { useEffect, useMemo, useRef, useState } from "react";
import {
  SHELF_GROUP_LABELS,
  SHELF_GROUP_ORDER,
  LOCKED_MODULES,
  SHELF_MODULES,
  SHELF_SUBGROUP_LABELS,
  SHELF_SUBGROUP_ORDER,
  type ModuleDef,
  type ShelfGroup,
  type ShelfSubgroup,
} from "./modules/registry";
import {
  REALITY_LABELS,
  realityBadgeTitle,
  realityForModule,
  subscribeReality,
  type RealityGrade,
} from "./modules/reality";

type Props = {
  onMap: Set<string>;
  onAdd: (mod: ModuleDef) => void;
  onRemove: (id: string) => void;
  /** After fitView+select on add — scroll shelf row when on-map filter is on (#64). */
  deskFocusModuleId?: string | null;
};

export type ShelfRealityFilter = "all" | RealityGrade;

const SHELF_FILTERS: { id: ShelfRealityFilter; label: string }[] = [
  { id: "all", label: "all" },
  { id: "live", label: "live" },
  { id: "door", label: "door" },
  { id: "local", label: "local" },
];

const REALITY_KEY_SS = "pulse-sandbox:shelf-reality-key";

type SubBucket = { sub: ShelfSubgroup; mods: ModuleDef[] };
type GroupBucket = { group: ShelfGroup; subs: SubBucket[]; count: number };

function readRealityKeyOpen(): boolean {
  try {
    return sessionStorage.getItem(REALITY_KEY_SS) === "1";
  } catch {
    return false;
  }
}

function moduleMatchesFilter(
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
  // Label/id only — no full-text notes (BACKLOG · WAVE-500 #130).
  return (
    m.label.toLowerCase().includes(q) || m.id.toLowerCase().includes(q)
  );
}

function buildShelfTree(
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
    const g = m.group ?? "tools";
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
      .map((sub) => ({ sub, mods: subMap.get(sub) ?? [] }))
      .filter((b) => b.mods.length > 0);
    const count = subs.reduce((n, b) => n + b.mods.length, 0);
    return { group, subs, count };
  }).filter((b) => b.count > 0);
}

function ShelfRow({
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
        {REALITY_LABELS[grade]}
      </span>
      <span className="shelf-row-label">{m.label}</span>
      <span className="shelf-row-act" aria-hidden>
        {live ? "−" : "+"}
      </span>
    </button>
  );
}

export function ModuleShelf({
  onMap,
  onAdd,
  onRemove,
  deskFocusModuleId = null,
}: Props) {
  const [filter, setFilter] = useState<ShelfRealityFilter>("all");
  const [onMapOnly, setOnMapOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [, bumpReality] = useState(0);
  const [realityKeyOpen, setRealityKeyOpen] = useState(readRealityKeyOpen);
  useEffect(() => subscribeReality(() => bumpReality((n) => n + 1)), []);
  const tree = useMemo(
    () => buildShelfTree(filter, onMapOnly, onMap, query),
    [filter, onMapOnly, onMap, query],
  );
  /** Accordion: one top tree open — buy doors first on cold start. */
  const [openGroup, setOpenGroup] = useState<ShelfGroup | null>("bridges");
  /** Nested: Fiat & P2P before OmniBridge so Coast/ProveX/CEX show first. */
  const [openSub, setOpenSub] = useState<string | null>("bridges:fiat");
  const visibleModuleIds = useMemo(() => {
    const ids: string[] = [];
    for (const { group, subs } of tree) {
      if (openGroup !== group) continue;
      for (const { sub, mods } of subs) {
        if (openSub !== `${group}:${sub}`) continue;
        for (const m of mods) ids.push(m.id);
      }
    }
    return ids;
  }, [tree, openGroup, openSub]);
  const [kbdFocusId, setKbdFocusId] = useState<string | null>(null);
  const rowRefs = useRef(new Map<string, HTMLButtonElement>());
  const shelfRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = shelfRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "j" && e.key !== "k") return;
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) return;
      const ids = visibleModuleIds;
      if (ids.length === 0) return;
      e.preventDefault();
      setKbdFocusId((cur) => {
        const i = cur ? ids.indexOf(cur) : -1;
        const nextIdx =
          e.key === "j"
            ? i < 0
              ? 0
              : Math.min(i + 1, ids.length - 1)
            : i < 0
              ? ids.length - 1
              : Math.max(i - 1, 0);
        return ids[nextIdx] ?? null;
      });
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [visibleModuleIds]);
  useEffect(() => {
    if (!kbdFocusId) return;
    const btn = rowRefs.current.get(kbdFocusId);
    btn?.scrollIntoView({ block: "nearest" });
  }, [kbdFocusId, openGroup, openSub]);
  useEffect(() => {
    if (!deskFocusModuleId) return;
    const mod = SHELF_MODULES.find((m) => m.id === deskFocusModuleId);
    if (!mod) return;
    const group = mod.group ?? "tools";
    const sub = mod.subgroup ?? "reference";
    setOpenGroup(group);
    setOpenSub(`${group}:${sub}`);
    setKbdFocusId(deskFocusModuleId);
    requestAnimationFrame(() => {
      rowRefs.current.get(deskFocusModuleId)?.scrollIntoView({ block: "nearest" });
    });
  }, [deskFocusModuleId]);
  useEffect(() => {
    setKbdFocusId(null);
  }, [filter, onMapOnly, query, openGroup, openSub]);
  const onMapCount = useMemo(() => {
    let n = 0;
    for (const m of SHELF_MODULES) {
      if (onMap.has(m.id)) n += 1;
    }
    // Locked network (etc.) is always on the desk — count it so on-map matches eyes.
    for (const m of LOCKED_MODULES) {
      if (onMap.has(m.id)) n += 1;
    }
    return n;
  }, [onMap]);

  return (
    <aside
      ref={shelfRef}
      className="module-shelf"
      tabIndex={-1}
      title="Shelf · j/k highlight rows in open subtree (click shelf first)"
    >
      <div className="shelf-head">
        <strong>Modules</strong>
        <button
          type="button"
          className="shelf-collapse-btn"
          title="Collapse all module trees"
          onClick={() => {
            setOpenGroup(null);
            setOpenSub(null);
          }}
        >
          Collapse
        </button>
      </div>
      <input
        type="search"
        className="shelf-search"
        placeholder="Label or id…"
        title="Label or module id — not notes (BACKLOG)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Filter modules by label or id"
      />
      <div className="shelf-filter" role="group" aria-label="Reality filter">
        {SHELF_FILTERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`shelf-filter-btn${filter === id ? " on" : ""}`}
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className={`shelf-filter-btn shelf-filter-map${onMapOnly ? " on" : ""}`}
          aria-pressed={onMapOnly}
          title="Show only modules already on the desk map"
          onClick={() => setOnMapOnly((v) => !v)}
        >
          on-map · {onMapCount}
        </button>
      </div>
      <details
        className="shelf-reality-key"
        open={realityKeyOpen}
        onToggle={(e) => {
          const open = (e.currentTarget as HTMLDetailsElement).open;
          setRealityKeyOpen(open);
          try {
            sessionStorage.setItem(REALITY_KEY_SS, open ? "1" : "0");
          } catch {
            /* ignore */
          }
        }}
      >
        <summary title="What the badges mean">
          live = quotes here · door = opens a site
        </summary>
        <p className="shelf-reality-key-body">
          <strong>live</strong> = quotes inside this desk (ProveX fee read, DEX
          stamps). <strong>door</strong> = opens a website / fee bookmark —
          Coinbase-style doors stay door even when the site is up.
        </p>
      </details>
      <div className="shelf-groups">
        {tree.length === 0 ? (
          <p className="shelf-empty">No modules match.</p>
        ) : null}
        {tree.map(({ group, subs, count }) => {
          const groupOpen = openGroup === group;
          return (
            <section key={group} className="shelf-tree">
              <button
                type="button"
                className="shelf-tree-toggle"
                aria-expanded={groupOpen}
                onClick={() => {
                  setOpenGroup(groupOpen ? null : group);
                  if (!groupOpen && subs[0]) {
                    setOpenSub(`${group}:${subs[0].sub}`);
                  }
                }}
              >
                <span className="shelf-tree-caret" aria-hidden>
                  {groupOpen ? "▾" : "▸"}
                </span>
                <span className="shelf-tree-label">
                  {SHELF_GROUP_LABELS[group]}
                </span>
                <span className="shelf-tree-count">{count}</span>
              </button>
              {groupOpen ? (
                <div className="shelf-tree-body">
                  {subs.map(({ sub, mods }) => {
                    const key = `${group}:${sub}`;
                    const subOpen = openSub === key;
                    return (
                      <div key={key} className="shelf-subtree">
                        <button
                          type="button"
                          className="shelf-subtree-toggle"
                          aria-expanded={subOpen}
                          onClick={() => setOpenSub(subOpen ? null : key)}
                        >
                          <span className="shelf-tree-caret" aria-hidden>
                            {subOpen ? "▾" : "▸"}
                          </span>
                          <span>{SHELF_SUBGROUP_LABELS[sub]}</span>
                          <span className="shelf-tree-count">{mods.length}</span>
                        </button>
                        {subOpen ? (
                          <div className="shelf-list">
                            {mods.map((m) => (
                              <ShelfRow
                                key={m.id}
                                m={m}
                                live={onMap.has(m.id)}
                                kbdFocus={kbdFocusId === m.id}
                                rowRef={(el) => {
                                  if (el) rowRefs.current.set(m.id, el);
                                  else rowRefs.current.delete(m.id);
                                }}
                                onAdd={onAdd}
                                onRemove={onRemove}
                              />
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </aside>
  );
}