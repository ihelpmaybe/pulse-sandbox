/**
 * Every ECOSYSTEM_CATALOG row has a unique lowercase id, valid group/status,
 * non-empty label, and valid https URL when present; report status histogram.
 */
import {
  ECOSYSTEM_CATALOG,
  ECO_GROUP_LABELS,
  catalogStatusCounts,
} from "../src/modules/ecosystemCatalog.ts";
import { ECO_STATUSES, type EcoStatus } from "../src/modules/ecosystemCatalogTypes.ts";

let fail = 0;

function bad(msg: string): void {
  fail += 1;
  console.error(`FAIL · ${msg}`);
}

const statusSet = new Set<string>(ECO_STATUSES);
const groupSet = new Set<string>(Object.keys(ECO_GROUP_LABELS));
const seenIds = new Set<string>();

for (const row of ECOSYSTEM_CATALOG) {
  if (!row.id || row.id !== row.id.trim() || row.id !== row.id.toLowerCase()) {
    bad(`invalid id “${String(row.id)}” (must be non-empty trimmed lowercase)`);
  } else if (seenIds.has(row.id)) {
    bad(`duplicate catalog id “${row.id}”`);
  } else {
    seenIds.add(row.id);
  }
  if (!row.label || !row.label.trim()) {
    bad(`${row.id}: missing label`);
  }
  if (!groupSet.has(row.group)) {
    bad(`${row.id}: invalid group “${String(row.group)}”`);
  }
  if (!row.status || !statusSet.has(row.status)) {
    bad(`${row.id}: invalid or missing status “${String(row.status)}”`);
  }
  if (row.url) {
    if (row.url !== row.url.trim()) {
      bad(`${row.id}: URL has leading/trailing whitespace`);
    }
    try {
      const parsed = new URL(row.url);
      if (parsed.protocol !== "https:") {
        bad(`${row.id}: non-https URL “${row.url}”`);
      }
    } catch {
      bad(`${row.id}: malformed URL “${row.url}”`);
    }
  }
}

const counts = catalogStatusCounts();
const total = ECOSYSTEM_CATALOG.length;
const summed = ECO_STATUSES.reduce((n, s) => n + counts[s], 0);

if (summed !== total) {
  bad(`status counts ${summed} !== catalog length ${total}`);
}

console.log(`ok · ecosystem catalog · ${total} rows (${seenIds.size} unique ids)`);
for (const s of ECO_STATUSES) {
  console.log(`  ${s}: ${counts[s as EcoStatus]}`);
}

process.exit(fail ? 1 : 0);