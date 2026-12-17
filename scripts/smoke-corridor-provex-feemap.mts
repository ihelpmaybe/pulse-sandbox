/**
 * Regression: bridge-provex + fee-map on desk → e-provex-feemap edge.
 */
import {
  CORRIDOR_FEE_MAP_ID,
  CORRIDOR_PROVEX_ID,
  mergeCorridorEdges,
} from "../src/fees/corridorEdges.ts";

let fail = 0;
function bad(msg: string) {
  fail += 1;
  console.error(`smoke-corridor-provex-feemap: FAIL ${msg}`);
}

const ids = new Set([CORRIDOR_PROVEX_ID, CORRIDOR_FEE_MAP_ID]);
const edges = mergeCorridorEdges([], ids);
const hit = edges.find((e) => e.id === "e-provex-feemap");
if (!hit) {
  bad("missing e-provex-feemap when ProveX + Fee Map on desk");
} else if (hit.source !== CORRIDOR_PROVEX_ID || hit.target !== CORRIDOR_FEE_MAP_ID) {
  bad(`bad ends ${hit.source}→${hit.target}`);
} else {
  console.log(
    `smoke-corridor-provex-feemap: OK ${hit.id} ${hit.source}→${hit.target}`,
  );
}

const alone = mergeCorridorEdges([], new Set([CORRIDOR_PROVEX_ID]));
if (alone.some((e) => e.id === "e-provex-feemap")) {
  bad("e-provex-feemap must not wire with ProveX alone");
}

if (fail) process.exit(1);
