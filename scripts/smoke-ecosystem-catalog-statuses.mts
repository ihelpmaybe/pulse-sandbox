/**
 * Every ECOSYSTEM_CATALOG row has a valid EcoStatus; report full status histogram.
 */
import {
  ECOSYSTEM_CATALOG,
  catalogStatusCounts,
} from "../src/modules/ecosystemCatalog.ts";
import { ECO_STATUSES, type EcoStatus } from "../src/modules/ecosystemCatalogTypes.ts";

let fail = 0;

function bad(msg: string): void {
  fail += 1;
  console.error(`FAIL · ${msg}`);
}

const statusSet = new Set<string>(ECO_STATUSES);

for (const row of ECOSYSTEM_CATALOG) {
  if (!row.status || !statusSet.has(row.status)) {
    bad(`${row.id}: invalid or missing status “${String(row.status)}”`);
  }
}

const counts = catalogStatusCounts();
const total = ECOSYSTEM_CATALOG.length;
const summed = ECO_STATUSES.reduce((n, s) => n + counts[s], 0);

if (summed !== total) {
  bad(`status counts ${summed} !== catalog length ${total}`);
}

console.log(`ok · ecosystem catalog · ${total} rows`);
for (const s of ECO_STATUSES) {
  console.log(`  ${s}: ${counts[s as EcoStatus]}`);
}

process.exit(fail ? 1 : 0);