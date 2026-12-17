/**
 * entry-door nodes must tidy into buy lane 0 (not orphan tools lane 5).
 * Also: retired rpc-pulsechain must not linger in LANE_ORDER.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Node } from "@xyflow/react";
import { tidyDeskNodes } from "../src/desk/tidyDeskLayout.ts";

const BUY_LANE_X = 40;
const TOOLS_LANE_X = 2000;
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const nodes = [
  {
    id: "entry-simpleswap",
    type: "entry-door",
    position: { x: 9999, y: 9999 },
    data: {},
  },
  {
    id: "entry-pulsegate",
    type: "entry-door",
    position: { x: 7777, y: 7777 },
    data: {},
  },
  {
    id: "entry-door-shared",
    type: "entry-door",
    position: { x: 8888, y: 8888 },
    data: {},
  },
  {
    id: "network-pulsechain",
    type: "network",
    position: { x: 0, y: 0 },
    data: {},
  },
] as Node[];

const out = tidyDeskNodes(nodes);
const doors = out.filter((n) => n.type === "entry-door");
if (doors.length !== 3) {
  console.error(
    `smoke-tidy-entry-door: FAIL expected 3 entry-door, got ${doors.length}`,
  );
  process.exit(1);
}
for (const d of doors) {
  if (d.position.x !== BUY_LANE_X) {
    console.error(
      `smoke-tidy-entry-door: FAIL ${d.id} x=${d.position.x} (want buy lane ${BUY_LANE_X}, not tools ${TOOLS_LANE_X})`,
    );
    process.exit(1);
  }
}

const tidyText = fs.readFileSync(
  path.join(root, "src", "desk", "tidyDeskLayout.ts"),
  "utf8",
);
if (tidyText.includes('"rpc-pulsechain"')) {
  console.error(
    "smoke-tidy-entry-door: FAIL retired rpc-pulsechain still in tidyDeskLayout",
  );
  process.exit(1);
}

for (const id of [
  "entry-simpleswap",
  "entry-pulseswap",
  "entry-tokensexpress",
  "entry-pulsegate",
] as const) {
  if (!tidyText.includes(`"${id}"`)) {
    console.error(`smoke-tidy-entry-door: FAIL missing ${id} in ENTRY_IDS/LANE_ORDER`);
    process.exit(1);
  }
}

console.log(
  "smoke-tidy-entry-door: OK entry-door → lane 0; ENTRY_IDS filled; rpc-pulsechain retired",
);
