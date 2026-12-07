/**
 * Registry shelf kinds ↔ deskNodeTypes keys (source scan — no React/CSS import).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const SHELF_FILES = [
  "src/modules/registryShelf.ts",
  "src/modules/registryShelfBuy.ts",
  "src/modules/registryShelfExtras.ts",
  "src/modules/exampleDoor.tsx",
  "src/modules/localShelfRows.ts",
];

const KIND_RE = /kind:\s*["']([a-z0-9-]+)["']/g;
const NODE_TYPES_RE =
  /export const deskNodeTypes\s*=\s*\{([\s\S]*?)\}\s*as const/;

let fail = 0;
let warn = 0;

function bad(msg) {
  fail += 1;
  console.error(`smoke-module-node-types: FAIL ${msg}`);
}

function noteWarn(msg) {
  warn += 1;
  console.warn(`smoke-module-node-types: WARN ${msg}`);
}

function readKinds(rel) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) return;
  const text = fs.readFileSync(p, "utf8");
  let m;
  while ((m = KIND_RE.exec(text)) !== null) {
    registryKinds.add(m[1]);
  }
}

const registryKinds = new Set();
for (const f of SHELF_FILES) readKinds(f);

const nodeTypesSrc = fs.readFileSync(
  path.join(root, "src/desk/nodeTypes.ts"),
  "utf8",
);
const block = NODE_TYPES_RE.exec(nodeTypesSrc);
if (!block) {
  bad("could not parse deskNodeTypes map");
  process.exit(1);
}
const nodeKeys = new Set(
  [...block[1].matchAll(/^\s*["']?([a-z0-9-]+)["']?\s*:/gm)].map((m) => m[1]),
);

for (const kind of registryKinds) {
  if (!nodeKeys.has(kind)) bad(`registry kind "${kind}" missing from deskNodeTypes`);
}

const ORPHAN_OK = new Set(["blank"]);
for (const key of nodeKeys) {
  if (registryKinds.has(key) || ORPHAN_OK.has(key)) continue;
  noteWarn(`deskNodeTypes["${key}"] has no registry module with that kind`);
}

if (fail) {
  console.error(`smoke-module-node-types: ${fail} error(s)`);
  process.exit(1);
}

console.log(
  `smoke-module-node-types: ok (${registryKinds.size} registry kinds, ${nodeKeys.size} node types${warn ? `, ${warn} warn` : ""})`,
);