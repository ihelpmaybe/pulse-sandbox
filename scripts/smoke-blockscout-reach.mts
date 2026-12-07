/**
 * Blockscout reach aggregate — getabi alone must not count as full scan up.
 */
import {
  blockscoutReachOk,
  publishDeskReachOverlay,
  realityForModule,
} from "../src/modules/reality.ts";

let fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) console.log("ok", msg);
  else {
    fail += 1;
    console.error("FAIL", msg);
  }
}

ok(
  blockscoutReachOk([
    { id: "api-scan", ok: true, claim: "live" },
    { id: "api-scan-getabi", ok: true, claim: "live" },
  ]),
  "both Blockscout probes up",
);
ok(
  !blockscoutReachOk([
    { id: "api-scan", ok: false, claim: "live" },
    { id: "api-scan-getabi", ok: true, claim: "live" },
  ]),
  "getabi alone ≠ blockscout up",
);
ok(
  !blockscoutReachOk([
    { id: "api-scan", ok: true, claim: "live" },
    { id: "api-scan-getabi", ok: false, claim: "live" },
  ]),
  "block API down blocks aggregate",
);

publishDeskReachOverlay([
  { id: "api-scan", ok: false, claim: "live" },
  { id: "api-scan-getabi", ok: true, claim: "live" },
]);
ok(
  realityForModule("pulse-explorer") === "down",
  "explorer overlay down when only getabi ok",
);
publishDeskReachOverlay([
  { id: "api-scan", ok: true, claim: "live" },
  { id: "api-scan-getabi", ok: true, claim: "live" },
]);
ok(
  realityForModule("pulse-explorer") === "unknown",
  "explorer never live from HTTP reach alone",
);

if (fail) process.exit(1);
console.log("smoke-blockscout-reach: pass");