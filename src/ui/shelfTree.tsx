import {
  MODULE_REGISTRY,
  SHELF_GROUP_ORDER,
  SHELF_MODULES,
  SHELF_SUBGROUP_ORDER,
  type ModuleDef,
  type ShelfGroup,
  type ShelfSubgroup,
} from "../modules/registry";
import {
  realityBadgeTitle,
  staticRealityForModule,
  REALITY_LABELS,
  type RealityGrade,
} from "../modules/reality";
import type { ShelfRealityFilter } from "./shelfFilters";
import { useState } from "react";
import { useDesk } from "../desk/DeskContext";
import { fetchHexGlobalFace, HEX_TOKEN } from "../chain/hexGlobal";
import { HEX_MODULE } from "../modules/hex";
import { moduleManifest } from "../modules/moduleManifest";
import { moduleAuditResult } from "../modules/moduleAudit";
import manifestSchemaUrl from "../../schemas/module-manifest-v1.schema.json?url";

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
  if (filter !== "all" && m.reality !== filter) return false;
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

function HexAuditRead({ rpcUrl }: { rpcUrl: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("No call recorded");
  async function sample() {
    setBusy(true);
    try {
      const read = await fetchHexGlobalFace(rpcUrl);
      setResult(read.ok ? `currentDay = ${read.currentDay}` : read.error);
    } catch {
      setResult("RPC read failed");
    } finally {
      setBusy(false);
    }
  }
  return <><button type="button" disabled={busy} onClick={() => void sample()}>
    {busy ? "Reading…" : "Read via selected RPC"}
  </button> <output>{result}</output></>;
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
  const grade: RealityGrade = m.reality;
  const { chainId, rpcUrl } = useDesk();
  const hex = m.id === HEX_MODULE.id;
  const gradeTitle = realityBadgeTitle(m.id, grade);
  const { issues, warnings, verdict } = moduleAuditResult(m, MODULE_REGISTRY);
  return (
    <div className="shelf-module-card">
      <button
        ref={rowRef}
        type="button"
        aria-label={`${live ? "Remove" : "Add"} ${m.label} ${live ? "from" : "to"} desk`}
        className={`shelf-row${live ? " on-map" : ""}${kbdFocus ? " kbd-focus" : ""}`}
        title={`${gradeTitle} · ${m.notes || m.label}`}
        onClick={() => (live ? onRemove(m.id) : onAdd(m))}
      >
        <span className={`shelf-reality r-${grade}`} title={gradeTitle}>
          {REALITY_LABELS[grade]}
        </span>
        <span className="shelf-row-label">{m.label}{m.atlasStatus && ` · ${m.atlasStatus}`}{m.communityReview && ` · Community: ${m.communityReview}`}</span>
        <span className="shelf-row-act" aria-hidden>
          {live ? "−" : "+"}
        </span>
      </button>
      <details className="shelf-manifest-audit">
        <summary aria-label={`Audit ${m.label}`}>Audit</summary>
        <strong>Registry checks · {verdict}</strong>
        <div>
          <a href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(moduleManifest(m), null, 2))}`}
            download={`${m.id}-manifest.json`}>Download manifest</a>
          {" · "}
          <a href={manifestSchemaUrl} download="module-manifest-v1.schema.json">Download schema</a>
        </div>
          <dl>
            <dt>Module version</dt><dd>{m.moduleVersion ?? "Undeclared"}</dd>
            {m.killIf && <><dt>Stop using if</dt><dd>{m.killIf}</dd></>}
            <dt>Registry grade / current badge</dt><dd>{staticRealityForModule(m.id)} / {grade}</dd>
            <dt>Contract address</dt><dd>{hex ? HEX_TOKEN : "Undeclared in shelf manifest"}</dd>
            <dt>Chain ID</dt><dd>{hex ? "369 / 1" : "Undeclared in shelf manifest"}</dd>
            <dt>Sample eth_call</dt><dd>{hex && (chainId === 369 || chainId === 1)
              ? <HexAuditRead key={chainId + rpcUrl} rpcUrl={rpcUrl} />
              : "No call recorded"}</dd>
            <dt>Contract audit</dt><dd>Unverified</dd>
          </dl>
        <p>{m.id} · {m.canSign ? "Signing declared" : "Read-only declared"}</p>
        <p>{[...issues, ...warnings].join(" ") || "Required modules resolve and permission checks pass."}</p>
      </details>
    </div>
  );
}
