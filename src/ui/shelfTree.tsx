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
import { researchExtraVisibleOnShelf } from "../lib/researchWorkerGate";
import { useState } from "react";
import { useDesk } from "../desk/DeskContext";
import { readHexAuditDay, HEX_TOKEN } from "../chain/hexGlobal";
import { HEX_MODULE } from "../modules/hex";
import { moduleManifest } from "../modules/moduleManifest";
import { checkDeclaredContract } from "../lib/contractAudit";
import { moduleAuditMarkdown, moduleAuditResult } from "../modules/moduleAudit";
import {
  formatAuditSnapshotDiff,
  loadModuleAuditSnapshot,
  saveModuleAuditSnapshot,
  snapshotFromModule,
} from "../modules/moduleAuditSnapshot";
import manifestSchemaUrl from "../../schemas/module-manifest-v1.schema.json?url";

type SubBucket = { sub: ShelfSubgroup; mods: ModuleDef[] };
export type GroupBucket = { group: ShelfGroup; subs: SubBucket[]; count: number };

export type ShelfSource = "First-party" | "Community";
export function shelfSource(m: ModuleDef): ShelfSource {
  return m.communityReview ? "Community" : "First-party";
}

export function moduleMatchesFilter(
  m: ModuleDef,
  filter: ShelfRealityFilter,
  onMapOnly: boolean,
  onMap: Set<string>,
  query: string,
  source: ShelfSource | "All" = "All",
): boolean {
  if (m.researchExtra && !researchExtraVisibleOnShelf(m.id)) return false;
  if (source !== "All" && shelfSource(m) !== source) return false;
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
  source: ShelfSource | "All" = "All",
): GroupBucket[] {
  const byGroup = new Map<ShelfGroup, Map<ShelfSubgroup, ModuleDef[]>>();
  for (const g of SHELF_GROUP_ORDER) {
    byGroup.set(g, new Map());
  }
  for (const m of SHELF_MODULES) {
    if (!moduleMatchesFilter(m, filter, onMapOnly, onMap, query, source)) continue;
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
  const [previous, setPrevious] = useState<bigint>();
  const [result, setResult] = useState("No call recorded");
  async function sample() {
    setBusy(true);
    try {
      const day = await readHexAuditDay(rpcUrl);
      if (previous === undefined) setResult(`Baseline: currentDay = ${day}`);
      else if (day === previous) setResult(`Unchanged: currentDay = ${day}`);
      else setResult(`Changed: currentDay ${previous} → ${day}`);
      setPrevious(day);
    } catch (error) {
      setResult(error instanceof Error ? error.message : "RPC read failed");
    } finally {
      setBusy(false);
    }
  }
  return <><button type="button" disabled={busy} onClick={() => void sample()}>
    {busy ? "Reading…" : previous === undefined ? "Read currentDay()" : "Re-run currentDay()"}
  </button> <output>{result}</output></>;
}

function ContractCheck({ rpcUrl, chainId, address }: { rpcUrl: string; chainId: number; address: string }) {
  const [status, setStatus] = useState("Unchecked");
  const [busy, setBusy] = useState(false);
  async function check() {
    setBusy(true);
    try {
      setStatus(await checkDeclaredContract(rpcUrl, chainId, address));
    } catch {
      setStatus("Check unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return <><button type="button" disabled={busy} onClick={check}>Check deployment</button>
    {" "}<output>{busy ? "Checking…" : status}</output></>;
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
  const audit = moduleAuditResult(m, MODULE_REGISTRY);
  const { issues, warnings, verdict } = audit;
  const [auditDiff, setAuditDiff] = useState<string[]>([]);
  const onAuditToggle = (open: boolean) => {
    if (!open) return;
    const prev = loadModuleAuditSnapshot(m.id);
    const next = snapshotFromModule(m, MODULE_REGISTRY);
    const diff = formatAuditSnapshotDiff(prev, next);
    setAuditDiff(diff);
    saveModuleAuditSnapshot(m.id, next);
  };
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
        <span className="shelf-row-label">{m.label}{m.atlasStatus && ` · ${m.atlasStatus}`} · {shelfSource(m)}{m.communityReview && ` · ${m.communityReview}`}</span>
        <span className="shelf-row-act" aria-hidden>
          {live ? "−" : "+"}
        </span>
      </button>
      <details className="shelf-manifest-audit" onToggle={(e) => onAuditToggle((e.currentTarget as HTMLDetailsElement).open)}>
        <summary aria-label={`Audit ${m.label}`}>Audit</summary>
        <strong>Registry checks · {verdict}</strong>
        {auditDiff.length > 0 && (
          <p className="hint" role="status">
            Since last audit: {auditDiff.join(" ")}
          </p>
        )}
        <div>
          <a href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(moduleManifest(m), null, 2))}`}
            download={`${m.id}-manifest.json`}>Download manifest</a>
          {" · "}
          <a href={manifestSchemaUrl} download="module-manifest-v1.schema.json">Download schema</a>
          {" · "}
          <a href={`data:text/markdown;charset=utf-8,${encodeURIComponent(moduleAuditMarkdown(m, audit))}`}
            download={`${m.id}-audit.md`}>Download audit report</a>
        </div>
          <dl>
            <dt>Module version</dt><dd>{m.moduleVersion ?? "Undeclared"}</dd>
            {m.killIf && <><dt>Stop using if</dt><dd>{m.killIf}</dd></>}
            {m.multiChainRoadmapReason && (
              <><dt>Multi-chain roadmap</dt><dd>{m.multiChainRoadmapReason}</dd></>
            )}
            <dt>Registry grade / current badge</dt><dd>{staticRealityForModule(m.id)} / {grade}</dd>
            {m.contracts?.length ? <>
              <dt>Declared contracts</dt>
              {m.contracts.map(contract => <dd key={`${contract.chainId}:${contract.address}`}>
                <code>{contract.address}</code> · Chain {contract.chainId}{" "}
                {chainId === contract.chainId
                  ? <ContractCheck key={rpcUrl} rpcUrl={rpcUrl} {...contract} />
                  : "Select the declared chain to check deployment."}
              </dd>)}
            </> : <>
            <dt>Contract address</dt><dd>{hex ? HEX_TOKEN : "Undeclared in shelf manifest"}</dd>
            <dt>Chain ID</dt><dd>{hex ? "369 / 1" : "Undeclared in shelf manifest"}</dd>
            </>}
            <dt>Sample eth_call</dt><dd>{hex && (chainId === 369 || chainId === 1)
              ? <HexAuditRead key={chainId + rpcUrl} rpcUrl={rpcUrl} />
              : "No call recorded"}</dd>
            {!m.contracts?.length && <><dt>Contract audit</dt><dd>Unverified</dd></>}
          </dl>
        <p>{m.id} · {m.canSign ? "Signing declared" : "Read-only declared"}</p>
        <p>{[...issues, ...warnings].join(" ") || "Required modules resolve and permission checks pass."}</p>
      </details>
    </div>
  );
}
