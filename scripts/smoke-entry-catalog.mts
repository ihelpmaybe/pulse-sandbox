/**
 * Bridge + buy entry doors — eco catalog ids resolve and fee/status match `entries.ts`.
 * No RPC; pure desk wiring.
 */
import { ecoById } from "../src/modules/ecosystemCatalog.ts";
import { ECOSYSTEM_CATALOG_ENTRY } from "../src/modules/ecosystemCatalogEntry.ts";
import {
  NEW_ENTRY_DOORS,
  entryDefByModuleId,
  entryEcoStatus,
  type EntryDef,
} from "../src/modules/entries.ts";

let fail = 0;

function ok(label: string): void {
  console.log(`ok · ${label}`);
}
function bad(label: string, detail: string): void {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

const BRIDGE_BUY_MODULE_IDS: readonly string[] = [
  ...NEW_ENTRY_DOORS.map((d) => d.moduleId),
  "entry-liberty",
  "entry-0xcoast",
  "entry-oldglory",
  "entry-kraken",
];

function numEq(a: number | undefined, b: number | undefined): boolean {
  return (a ?? 0) === (b ?? 0);
}

function assertEcoRow(catalogId: string, wantModuleId: string): void {
  const row = ecoById(catalogId);
  if (!row) {
    bad(`ecoById · ${catalogId}`, "missing");
    return;
  }
  if (row.moduleId !== wantModuleId) {
    bad(
      `ecoById · ${catalogId}`,
      `moduleId ${row.moduleId ?? "—"} ≠ ${wantModuleId}`,
    );
    return;
  }
  ok(`ecoById · ${catalogId} → ${wantModuleId}`);
}

function assertFeesAlign(def: EntryDef): void {
  const row = ecoById(def.moduleId);
  if (!row) return;
  const { spreadBps, fixedUsd, withdrawalUsd } = def.fees;
  if (!numEq(row.spreadBps, spreadBps)) {
    bad(
      `fees · ${def.moduleId}`,
      `spreadBps catalog=${row.spreadBps} entries=${spreadBps}`,
    );
    return;
  }
  if (!numEq(row.fixedUsd, fixedUsd)) {
    bad(
      `fees · ${def.moduleId}`,
      `fixedUsd catalog=${row.fixedUsd} entries=${fixedUsd}`,
    );
    return;
  }
  if (!numEq(row.withdrawalUsd, withdrawalUsd)) {
    bad(
      `fees · ${def.moduleId}`,
      `withdrawalUsd catalog=${row.withdrawalUsd} entries=${withdrawalUsd}`,
    );
    return;
  }
  const wantStatus = entryEcoStatus(def);
  if (row.status !== wantStatus) {
    bad(
      `status · ${def.moduleId}`,
      `catalog=${row.status} want=${wantStatus} (claim ${def.claimGrade ?? "—"})`,
    );
    return;
  }
  ok(`fees · ${def.moduleId} · ${wantStatus}`);
}

export function runEntryCatalogSmoke(): number {
  fail = 0;
  for (const id of BRIDGE_BUY_MODULE_IDS) {
    assertEcoRow(id, id);
  }
  for (const row of ECOSYSTEM_CATALOG_ENTRY) {
    if (!row.moduleId) continue;
    const def = entryDefByModuleId(row.moduleId);
    if (!def) {
      bad(`entries · ${row.moduleId}`, "no EntryDef");
      continue;
    }
    assertFeesAlign(def);
  }
  if (fail > 0) {
    console.error(`entry-catalog smoke: ${fail} fail`);
    return fail;
  }
  console.log("entry-catalog smoke: ok");
  return 0;
}

const entryArg = process.argv[1]?.replace(/\\/g, "/");
if (entryArg?.endsWith("smoke-entry-catalog.mts")) {
  const n = runEntryCatalogSmoke();
  if (n > 0) process.exit(1);
}