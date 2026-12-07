/**
 * No Pro tier for data — policy + schema smoke.
 * Run: node scripts/smoke-equal-data.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const BANNED = [
  "proTier",
  "dataTier",
  "requiresPro",
  "paidData",
  "entitlement",
  "dataEntitlement",
];

function dataProTierViolation(input) {
  for (const key of BANNED) {
    const value = input[key];
    if (value == null || value === false || value === "") continue;
    return `Data Pro tier field "${key}" is forbidden — every install gets the same data modules.`;
  }
  const blob = [input.id, input.label, input.notes]
    .filter((part) => typeof part === "string")
    .join(" ");
  if (/\bpro\s*tier\b/i.test(blob) && /\b(unlock|subscribe|premium data|paid data)\b/i.test(blob)) {
    return "Module copy markets a Pro tier that unlocks data — forbidden.";
  }
  return null;
}

assert.equal(
  dataProTierViolation({ id: "research", label: "Research", notes: "loopback tables" }),
  null,
  "honest research row ok",
);
assert.match(
  dataProTierViolation({ id: "x", proTier: "gold" }) ?? "",
  /proTier/,
  "proTier field rejected",
);
assert.match(
  dataProTierViolation({
    id: "paid-pack",
    label: "Pro tier unlock",
    notes: "Subscribe to unlock premium data feeds",
  }) ?? "",
  /Pro tier/,
  "marketing copy rejected",
);

const schema = JSON.parse(
  readFileSync(path.join(root, "schemas/module-manifest-v1.schema.json"), "utf8"),
);
for (const key of BANNED) {
  assert.equal(schema.properties[key], false, `schema forbids ${key}`);
}

const equalitySrc = readFileSync(
  path.join(root, "src/modules/operatorEquality.ts"),
  "utf8",
);
assert.ok(equalitySrc.includes("EQUAL_DATA_FACE"), "exports face constant");
assert.ok(equalitySrc.includes("no Pro tier"), "face mentions no Pro tier");
assert.ok(equalitySrc.includes("proTier"), "bans proTier key");

const shelfSrc = readFileSync(path.join(root, "src/ModuleShelf.tsx"), "utf8");
assert.match(shelfSrc, /EQUAL_DATA_FACE/);

const auditSrc = readFileSync(path.join(root, "src/modules/moduleAudit.ts"), "utf8");
assert.match(auditSrc, /dataProTierViolation/);

const localSrc = readFileSync(
  path.join(root, "src/modules/localModulePermissions.ts"),
  "utf8",
);
assert.match(localSrc, /dataProTierViolation/);

console.log("smoke-equal-data: ok");
