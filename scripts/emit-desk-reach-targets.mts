/** Write desk-reach-targets.json for portable serve-desk.ps1 (same list as Vite). */
import { writeFileSync } from "node:fs";
import { DESK_REACH_TARGETS } from "../src/lib/deskReachTargets.ts";

const out = process.argv[2];
if (!out) {
  console.error("usage: emit-desk-reach-targets.mts <out.json>");
  process.exit(1);
}

writeFileSync(out, `${JSON.stringify(DESK_REACH_TARGETS, null, 2)}\n`, "utf8");
console.log(`wrote ${DESK_REACH_TARGETS.length} targets → ${out}`);
