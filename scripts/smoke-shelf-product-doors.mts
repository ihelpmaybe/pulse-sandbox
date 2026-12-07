/**
 * SHELF_PRODUCT_DOORS — catalogId resolves via ecoById; registry id is eco-${id} or deep moduleId.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ecoById } from "../src/modules/ecosystemCatalog.ts";
import { SHELF_PRODUCT_DOORS } from "../src/modules/shelfProductDoors.ts";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const REGISTRY_SCAN = [
  "src/modules/registryShelf.ts",
  "src/modules/registryShelfBuy.ts",
  "src/modules/registryShelfExtras.ts",
  "src/modules/exampleDoor.tsx",
  "src/modules/localShelfRows.ts",
];

const registryIds = new Set<string>();
const idRe = /\bid:\s*["']([a-z0-9-]+)["']/g;

for (const rel of REGISTRY_SCAN) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) continue;
  const text = fs.readFileSync(p, "utf8");
  let m: RegExpExecArray | null;
  idRe.lastIndex = 0;
  while ((m = idRe.exec(text)) !== null) {
    registryIds.add(m[1]);
  }
}

const extrasPath = path.join(root, "src/modules/registryShelfExtras.ts");
const extrasSrc = fs.readFileSync(extrasPath, "utf8");
const shelfDoorTemplate =
  extrasSrc.includes("SHELF_PRODUCT_DOORS.map") &&
  /id:\s*`eco-\$\{door\.catalogId\}`/.test(extrasSrc);

let fail = 0;

function ok(label: string): void {
  console.log(`ok · ${label}`);
}

function bad(label: string, detail: string): void {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

if (!shelfDoorTemplate) {
  bad("registryShelfExtras", "missing SHELF_PRODUCT_DOORS → eco-${door.catalogId} wiring");
}

for (const door of SHELF_PRODUCT_DOORS) {
  const item = ecoById(door.catalogId);
  if (!item) {
    bad(door.catalogId, "ecoById missing");
    continue;
  }
  ok(`ecoById · ${door.catalogId}`);

  const ecoShelfId = `eco-${door.catalogId}`;
  const catalogModuleId = item.moduleId ?? ecoShelfId;

  if (shelfDoorTemplate) {
    registryIds.add(ecoShelfId);
  }

  const shelfRow = registryIds.has(ecoShelfId);
  const deepRow =
    catalogModuleId !== ecoShelfId && registryIds.has(catalogModuleId);

  if (!shelfRow && !deepRow) {
    bad(
      door.catalogId,
      `registry missing ${ecoShelfId} or deep id ${catalogModuleId}`,
    );
    continue;
  }

  if (deepRow && !shelfRow) {
    ok(`registry · ${door.catalogId} → deep ${catalogModuleId}`);
  } else {
    ok(`registry · ${door.catalogId} → ${ecoShelfId}`);
  }
}

if (fail) {
  console.error(`\n${fail} failure(s)`);
  process.exit(1);
}

console.log(`smoke-shelf-product-doors: ok (${SHELF_PRODUCT_DOORS.length} doors)`);