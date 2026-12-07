/**
 * Desk persist: atlas eco-doors re-hydrate catalog fields after JSON round-trip.
 * (Full ensureLockedCore path is browser/desktop — import graph pulls Vite CSS.)
 */
import {
  reviveAtlasPersistedNodes,
  reviveEcoDoorNode,
  isAtlasPersistedNode,
} from "../src/desk/deskAtlasPersist.ts";
import { defaultEcoDoorData } from "../src/modules/ecoDoor.ts";

let fail = 0;

function ok(label: string): void {
  console.log(`ok · ${label}`);
}
function bad(label: string, detail: string): void {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

function main(): void {
  const catalogId = "dex-9inch";
  const doorData = defaultEcoDoorData(catalogId);
  const node = {
    id: `eco-${catalogId}`,
    type: "eco-door",
    position: { x: 12, y: 34 },
    data: doorData,
  };

  if (!isAtlasPersistedNode(node) || !isAtlasPersistedNode({ id: "ecosystem-atlas", type: "ecosystem-atlas", position: { x: 0, y: 0 }, data: {} })) {
    bad("isAtlasPersistedNode", "missed atlas nodes");
  } else {
    ok("isAtlasPersistedNode");
  }

  const stripped = {
    ...node,
    data: { catalogId, label: "saved label" },
  };
  const revived = reviveEcoDoorNode(stripped);
  const data = revived.data as { catalogId?: string; origin?: string; feeHop?: unknown };
  if (data.catalogId === catalogId && data.origin?.length && data.feeHop) {
    ok("reviveEcoDoorNode restores catalog fields");
  } else {
    bad("reviveEcoDoorNode", JSON.stringify(data));
  }

  const batch = reviveAtlasPersistedNodes([
    node,
    {
      id: "ecosystem-atlas",
      type: "ecosystem-atlas",
      position: { x: 1, y: 2 },
      data: { filterGroup: "dex" },
    },
  ]);
  if (batch.length === 2 && batch.every((n) => n.type)) {
    ok("reviveAtlasPersistedNodes batch");
  } else {
    bad("reviveAtlasPersistedNodes", String(batch.length));
  }

  if (fail) process.exit(1);
  console.log("smoke-desk-atlas-persist: ok");
}

main();