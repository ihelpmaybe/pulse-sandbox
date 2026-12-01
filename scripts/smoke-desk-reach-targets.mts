/**
 * desk-reach-targets.json must match DESK_REACH_TARGETS (portable pack fan-out).
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { DESK_REACH_TARGETS } from "../src/lib/deskReachTargets.ts";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const raw = readFileSync(join(root, "scripts", "desk-reach-targets.json"), "utf8");
const packed = JSON.parse(raw) as { id: string }[];

let fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) console.log("ok", msg);
  else {
    fail += 1;
    console.error("FAIL", msg);
  }
}

ok(packed.length === DESK_REACH_TARGETS.length, `count ${packed.length}`);
ok(
  packed.every((row, i) => row.id === DESK_REACH_TARGETS[i]?.id),
  "ids in order match TS",
);

if (fail) {
  console.error(`smoke-desk-reach-targets: ${fail} fail(s)`);
  process.exit(1);
}
console.log("smoke-desk-reach-targets: pass");
