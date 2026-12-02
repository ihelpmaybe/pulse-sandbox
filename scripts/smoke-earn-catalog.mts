/**
 * Earn shelf smoke — eco catalog moduleIds, registry shelf makers, corridor edge ids.
 * No RPC; pure desk wiring.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { ecoById } from "../src/modules/ecosystemCatalog.ts";
import { LIQUID_LOANS_MODULE } from "../src/modules/liquidLoans.ts";
import { PHIAT_MODULE } from "../src/modules/phiat.ts";
import { POWERCITY_MODULE } from "../src/modules/powercity.ts";
import { PHUX_MODULE } from "../src/modules/phux.ts";
import { PHAME_MODULE } from "../src/modules/phame.ts";
import {
  CORRIDOR_EDGE_RULES,
  CORRIDOR_LIQUIDLOANS_ID,
  CORRIDOR_PHAME_ID,
  CORRIDOR_PHIAT_ID,
  CORRIDOR_PHUX_ID,
  CORRIDOR_POWERCITY_ID,
  CORRIDOR_TRIGGER_MODULE_IDS,
} from "../src/fees/corridorEdges.ts";

let fail = 0;

function ok(label: string): void {
  console.log(`ok · ${label}`);
}
function bad(label: string, detail: string): void {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SHELF_SRC = readFileSync(
  join(ROOT, "src/modules/registryShelf.ts"),
  "utf8",
);

const EARN_CATALOG: readonly { catalogId: string; module: { id: string } }[] =
  [
    { catalogId: "earn-liquidloans", module: LIQUID_LOANS_MODULE },
    { catalogId: "earn-phiat", module: PHIAT_MODULE },
    { catalogId: "earn-powercity", module: POWERCITY_MODULE },
    { catalogId: "dex-phux", module: PHUX_MODULE },
    { catalogId: "perp-phame", module: PHAME_MODULE },
  ];

const SHELF_MAKERS: readonly {
  maker: string;
  modRef: string;
}[] = [
  { maker: "makeLiquidLoansNode", modRef: "LIQUID_LOANS_MODULE" },
  { maker: "makePhiatNode", modRef: "PHIAT_MODULE" },
  { maker: "makePowercityNode", modRef: "POWERCITY_MODULE" },
  { maker: "makePhuxNode", modRef: "PHUX_MODULE" },
  { maker: "makePhameNode", modRef: "PHAME_MODULE" },
];

function catalogModule(catalogId: string, wantModuleId: string): void {
  const row = ecoById(catalogId);
  if (!row) {
    bad(`catalog · ${catalogId}`, "missing");
    return;
  }
  if (row.moduleId !== wantModuleId) {
    bad(`catalog · ${catalogId}`, `moduleId ${row.moduleId} ≠ ${wantModuleId}`);
    return;
  }
  ok(`catalog · ${catalogId} → ${wantModuleId}`);
}

function mainCatalog(): void {
  for (const { catalogId, module } of EARN_CATALOG) {
    catalogModule(catalogId, module.id);
  }
}

function mainShelf(): void {
  for (const { maker, modRef } of SHELF_MAKERS) {
    if (!SHELF_SRC.includes(maker) || !SHELF_SRC.includes(`${modRef}.id`)) {
      bad("shelf", `missing ${maker} / ${modRef}.id`);
    } else {
      ok(`shelf · ${maker}`);
    }
  }
}

const CORRIDOR_EARN_IDS = [
  { label: "liquidloans", id: CORRIDOR_LIQUIDLOANS_ID, slug: "liquidloans" },
  { label: "phiat", id: CORRIDOR_PHIAT_ID, slug: "phiat" },
  { label: "powercity", id: CORRIDOR_POWERCITY_ID, slug: "powercity" },
  { label: "phux", id: CORRIDOR_PHUX_ID, slug: "phux" },
  { label: "phame", id: CORRIDOR_PHAME_ID, slug: "phame" },
] as const;

function mainCorridor(): void {
  const ruleIds = new Set(CORRIDOR_EDGE_RULES.map((r) => r.id));
  for (const { label, id, slug } of CORRIDOR_EARN_IDS) {
    if (!CORRIDOR_TRIGGER_MODULE_IDS.has(id)) {
      bad(`corridor · trigger`, `${label} ${id}`);
    } else {
      ok(`corridor · trigger ${id}`);
    }
    for (const suffix of [
      `e-coins-${slug}`,
      `e-watch-${slug}`,
      `e-${slug}-feemap`,
    ] as const) {
      if (!ruleIds.has(suffix)) {
        bad(`corridor · rule`, suffix);
      } else {
        ok(`corridor · ${suffix}`);
      }
    }
  }
}

function main(): void {
  mainCatalog();
  mainShelf();
  mainCorridor();
  if (fail) {
    console.error(`smoke:earn · ${fail} fail(s)`);
    process.exit(1);
  }
  console.log("smoke:earn · ok");
}

main();