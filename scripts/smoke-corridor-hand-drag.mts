/**
 * Hand-dragged corridor rule edges keep custom source/target after merge / module drop.
 */
import type { Edge } from "@xyflow/react";
import {
  CORRIDOR_FEE_MAP_ID,
  CORRIDOR_PROVEX_ID,
  CORRIDOR_PULSEX_ID,
  mergeCorridorEdges,
} from "../src/fees/corridorEdges.ts";

let fail = 0;
function bad(msg: string) {
  fail += 1;
  console.error(`smoke-corridor-hand-drag: FAIL ${msg}`);
}

const dragged: Edge = {
  id: "e-provex-pulsex",
  source: CORRIDOR_PULSEX_ID, // swapped vs rule (rule is ProveX→PulseX)
  target: CORRIDOR_PROVEX_ID,
  sourceHandle: "out",
  targetHandle: "in",
  data: { hand: true },
};

const two = new Set([CORRIDOR_PROVEX_ID, CORRIDOR_PULSEX_ID]);
const afterTidy = mergeCorridorEdges([dragged], two);
const kept = afterTidy.find((e) => e.id === "e-provex-pulsex");
if (!kept) bad("hand edge dropped on tidy");
else if (kept.source !== CORRIDOR_PULSEX_ID || kept.target !== CORRIDOR_PROVEX_ID) {
  bad(`hand ends rewritten ${kept.source}→${kept.target}`);
} else if (kept.data?.hand !== true) {
  bad("hand flag cleared");
}

/* Drop Fee Map onto desk — hand arrow must still keep custom ends. */
const three = new Set([...two, CORRIDOR_FEE_MAP_ID]);
const afterDrop = mergeCorridorEdges(afterTidy, three);
const still = afterDrop.find((e) => e.id === "e-provex-pulsex");
if (!still) bad("hand edge lost after Fee Map drop");
else if (still.source !== CORRIDOR_PULSEX_ID || still.target !== CORRIDOR_PROVEX_ID) {
  bad(`hand ends rewritten after drop ${still.source}→${still.target}`);
}

/* Non-hand rule edge: dragged ends still preserved via prev merge (hours-103). */
const soft: Edge = {
  id: "e-provex-feemap",
  source: CORRIDOR_FEE_MAP_ID,
  target: CORRIDOR_PROVEX_ID,
  sourceHandle: "out",
  targetHandle: "in",
};
const softOut = mergeCorridorEdges([soft], three);
const softKept = softOut.find((e) => e.id === "e-provex-feemap");
if (!softKept) bad("soft-drag rule edge missing");
else if (
  softKept.source !== CORRIDOR_FEE_MAP_ID ||
  softKept.target !== CORRIDOR_PROVEX_ID
) {
  bad(`soft-drag ends lost ${softKept.source}→${softKept.target}`);
}

if (fail) process.exit(1);
console.log(
  "smoke-corridor-hand-drag: OK hand + soft-drag corridor ends survive tidy/drop",
);
