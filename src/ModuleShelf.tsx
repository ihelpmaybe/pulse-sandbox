import { useEffect, useMemo, useRef, useState } from "react";
import { probeResearchWorkerReality } from "./lib/researchWorkerProbe";
import { subscribeResearchWorkerGate } from "./lib/researchWorkerGate";
import { DeskCommunityAudit } from "./ui/DeskCommunityAudit";
import {
  SHELF_GROUP_LABELS,
  LOCKED_MODULES,
  MODULE_REGISTRY,
  SHELF_MODULES,
  SHELF_SUBGROUP_LABELS,
  type ModuleDef,
  type ShelfGroup,
} from "./modules/registry";
import { EQUAL_DATA_FACE } from "./modules/operatorEquality";
import {
  realityBadgeTitle,
  REALITY_LABELS,
  subscribeReality,
} from "./modules/reality";
import {
  REALITY_KEY_SS,
  SHELF_FILTERS,
  readRealityKeyOpen,
  type ShelfRealityFilter,
} from "./ui/shelfFilters";
import {

  ShelfRow,
  buildShelfTree,
  moduleMatchesFilter,
  shelfSource,
  type ShelfSource,
} from "./ui/shelfTree";

type Props = {
  onMap: Set<string>;
  onAdd: (mod: ModuleDef) => void;
  onRemove: (id: string) => void;
  /** Export ordered walk JSON from current map + arrows (no calldata). */
  onSaveDeskAsWalk?: () => void;
  /** After fitView+select on add — scroll shelf row when on-map filter is on (#64). */
  deskFocusModuleId?: string | null;
};

export type { ShelfRealityFilter };

/** Front door. Everything else stays in the trees below. */
const PREMIER_IDS = [
  "network-pulsechain",
  "pulse-hex",
  "trade-pulsex",
  "bridge-provex",
] as const;

export function ModuleShelf({
  onMap,
  onAdd,
  onRemove,
  onSaveDeskAsWalk,
  deskFocusModuleId = null,
}: Props) {
  const [filter, setFilter] = useState<ShelfRealityFilter>("all");
  const [onMapOnly, setOnMapOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<ShelfSource | "All">("All");
  const [auditId, setAuditId] = useState("");
  const [workerStatus, setWorkerStatus] = useState("");
  const audited = MODULE_REGISTRY.find((module) => module.id === auditId);
  const [realityRevision, bumpReality] = useState(0);
  const [realityKeyOpen, setRealityKeyOpen] = useState(readRealityKeyOpen);
  useEffect(() => subscribeReality(() => bumpReality((n) => n + 1)), []);
  useEffect(() => subscribeResearchWorkerGate(() => bumpReality((n) => n + 1)), []);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const probe = await probeResearchWorkerReality();
      if (cancelled) return;
      setWorkerStatus(
        probe.up
          ? `Online · v${probe.version ?? "?"}`
          : "Offline — research shelf stays local.",
      );
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  const { tree, premier } = useMemo(() => {
    const nextTree = buildShelfTree(filter, onMapOnly, onMap, query, source);
    const nextPremier: ModuleDef[] = [];
    for (const id of PREMIER_IDS) {
      const m = MODULE_REGISTRY.find((row) => row.id === id);
      if (!m) continue;
      if (!moduleMatchesFilter(m, filter, onMapOnly, onMap, query, source)) continue;
      nextPremier.push(m);
    }
    return { revision: realityRevision, tree: nextTree, premier: nextPremier };
  }, [filter, onMapOnly, onMap, query, source, realityRevision]);
  /** Trees stay shut. Front door is the four buttons above, not an open catalog. */
  const [openGroup, setOpenGroup] = useState<ShelfGroup | null>(null);
  const [openSub, setOpenSub] = useState<string | null>("buy:fiat");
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
      if (t instanceof HTMLElement && t.closest("input, textarea, select")) return;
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
    const group = mod.group ?? "plan";
    const sub = mod.subgroup ?? "reference";
    setOpenGroup(group);
    setOpenSub(`${group}:${sub}`);
    setKbdFocusId(deskFocusModuleId);
    const raf = requestAnimationFrame(() => {
      rowRefs.current.get(deskFocusModuleId)?.scrollIntoView({ block: "nearest" });
    });
    return () => cancelAnimationFrame(raf);
  }, [deskFocusModuleId]);
  useEffect(() => {
    setKbdFocusId((cur) => (cur && visibleModuleIds.includes(cur) ? cur : null));
  }, [visibleModuleIds]);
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
      {onSaveDeskAsWalk ? (
        <button
          type="button"
          className="shelf-desk-walk-btn"
          title="Ordered steps from on-map modules · arrow path in provenance · param hints only"
          onClick={onSaveDeskAsWalk}
        >
          Save desk as walk
        </button>
      ) : null}
      <p className="hint shelf-equal-data" title="Operator equality — data is not a paid unlock">
        {EQUAL_DATA_FACE}
      </p>
      <details className="shelf-reality-key">
        <summary>Local research worker</summary>
        <p className="hint">
          Equal install for every user: from the repo root run{" "}
          <code>uv run --project worker pulse-worker</code>
          {" "}(see worker README). Desk works without it.
        </p>
        <button type="button" disabled={workerStatus === "Checking…"} onClick={async () => {
          setWorkerStatus("Checking…");
          try {
            const probe = await probeResearchWorkerReality();
            setWorkerStatus(
              probe.up
                ? `Online · v${probe.version ?? "?"}`
                : "Research worker offline. Continue using the desk.",
            );
          } catch {
            setWorkerStatus("Research worker check failed. Continue using the desk.");
          }
        }}>Check health</button>
        <span role="status">{workerStatus}</span>
      </details>
      <details className="shelf-reality-key">
        <summary>Audit module permissions</summary>
        <select aria-label="Module to audit" value={auditId} onChange={(event) => setAuditId(event.target.value)}>
          <option value="">Choose a module</option>
          {MODULE_REGISTRY.map((module) => (
            <option key={module.id} value={module.id}>{module.label}</option>
          ))}
        </select>
        {audited && (
          <dl>
            <dt>Module ID</dt><dd>{audited.id}</dd>
            <dt>Signing permission (canSign)</dt><dd>{audited.canSign ? "Yes" : "No"}</dd>
            <dt>Shell permission</dt><dd>None declared</dd>
          </dl>
        )}
      </details>
      <DeskCommunityAudit registry={MODULE_REGISTRY} onMap={onMap} />
      <label>Module source{" "}
        <select value={source} onChange={event => setSource(event.target.value as ShelfSource | "All")}>
          <option>All</option>
          <option>First-party</option>
          <option>Community</option>
        </select>
      </label>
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
          <summary>What the shelf badges mean</summary>
        <p className="shelf-reality-key-body">
            <strong>live</strong> means the desk verified an on-chain read.{" "}
            <strong>door</strong> marks an external destination or fee bookmark.{" "}
            <strong>local</strong> runs in the desk or on this device.{" "}
            <strong>down</strong> means the last probe failed.{" "}
            <strong>?</strong> means the grade is unknown.
        </p>
      </details>
      {premier.length > 0 ? (
        <div className="shelf-premier" aria-label="Start here">
          <span className="shelf-premier-label">Start here</span>
          <p className="hint shelf-premier-guide">
            Still buy on an exchange? Add a Coinbase/Kraken door. Already on
            Pulse? Add PulseX — not your seed phrase.
          </p>
          <div className="shelf-premier-grid">
            {premier.map((m) => {
              const live = onMap.has(m.id);
              const grade = m.reality;
              const gradeTitle = realityBadgeTitle(m.id, grade);
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`shelf-premier-btn${live ? " on-map" : ""}`}
                    disabled={live && m.locked}
                    aria-label={m.locked && live ? `${m.label} is locked on the desk` : `${live ? "Remove" : "Add"} ${m.label} ${live ? "from" : "to"} desk`}
                  title={
                    m.locked
                      ? `${gradeTitle} · ${m.label} · always on this desk`
                      : `${gradeTitle} · ${m.notes || m.label}`
                  }
                  onClick={() => {
                    if (live) {
                      if (!m.locked) onRemove(m.id);
                      return;
                    }
                    onAdd(m);
                  }}
                >
                  <span className={`shelf-reality r-${grade}`} title={gradeTitle}>
                    {REALITY_LABELS[grade]}
                  </span>
                  <span className="shelf-premier-label-text">{m.label} · {shelfSource(m)}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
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
