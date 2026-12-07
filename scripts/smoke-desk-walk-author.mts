/**
 * Desk walk authoring — no React/CSS imports.
 */
import {
  WALK_KIND_ALLOWLIST,
  validateWalkPack,
  walkSchemaKindAllowlist,
} from "../src/modules/walkPack.ts";
import {
  ROUTE_WALK_STEPS,
  STAMP_CEX_WALK_MODULE_IDS,
  builtinRouteWalkSchemaError,
  routeWalkModuleIdsForDeskStamp,
  routeWalkStepModuleAllowlist,
  uniqueModuleIdsInWalkOrder,
} from "../src/modules/route-walk.ts";
import { buildWalkPackFromDesk } from "../src/desk/deskWalkAuthor.ts";

let fail = 0;
function assert(cond: boolean, msg: string): void {
  if (!cond) {
    fail += 1;
    console.error(`smoke-desk-walk-author: FAIL ${msg}`);
  }
}

const schemaKinds = walkSchemaKindAllowlist();
assert(
  schemaKinds.join() === WALK_KIND_ALLOWLIST.join(),
  "walk schema kind export matches allowlist",
);
assert(builtinRouteWalkSchemaError() === null, "builtin route-walk D1 schema");
for (const step of ROUTE_WALK_STEPS) {
  assert(WALK_KIND_ALLOWLIST.includes(step.kind), `cex step kind ${step.kind} in schema`);
  assert(typeof step.moduleId === "string" && step.moduleId.length > 0, `${step.id} moduleId`);
  assert(step.params && Object.keys(step.params).length > 0, `${step.id} params`);
}
const walkModules = uniqueModuleIdsInWalkOrder(ROUTE_WALK_STEPS);
assert(walkModules.includes("onramp-coinbase"), "cex walk names coinbase");
const allow = new Set(routeWalkStepModuleAllowlist());
for (const step of ROUTE_WALK_STEPS) {
  assert(allow.has(step.moduleId ?? ""), `${step.id} module in stamp/walk allowlist`);
}
assert(
  STAMP_CEX_WALK_MODULE_IDS.join() === routeWalkModuleIdsForDeskStamp().join(),
  "desk stamp uses STAMP_CEX_WALK_MODULE_IDS",
);
assert(
  STAMP_CEX_WALK_MODULE_IDS.every(
    (id) => id === "trezor-wallet" || ROUTE_WALK_STEPS.some((s) => s.moduleId === id),
  ),
  "stamp modules named on walk steps except trezor signing hop",
);

const deskNodes = [
  { id: "onramp-coinbase", type: "onramp", position: { x: 0, y: 0 }, data: { label: "Coinbase" } },
  { id: "pulse-bridge", type: "bridge", position: { x: 0, y: 0 }, data: {} },
  { id: "trade-pulsex", type: "trade", position: { x: 0, y: 0 }, data: {} },
] as const;
const deskEdges = [
  { id: "e1", source: "onramp-coinbase", target: "pulse-bridge" },
  { id: "e2", source: "pulse-bridge", target: "trade-pulsex" },
];
const deskPack = buildWalkPackFromDesk([...deskNodes], { edges: deskEdges });
assert(validateWalkPack(deskPack) !== null, "desk-authored pack validates");
assert(deskPack.walk.steps.length === 3, "desk walk captures modules");
assert(deskPack.walk.steps[0]?.moduleId === "onramp-coinbase", "door first");
assert(deskPack.walk.steps[0]?.params?.door === "onramp-coinbase", "param hints on steps");
assert(
  deskPack.provenance.sources.some((s) => s.startsWith("desk:arrows:")),
  "arrow path in provenance",
);

const miniPack = buildWalkPackFromDesk([...deskNodes], {
  edges: deskEdges,
  deskRpcUrl: "http://127.0.0.1:8545",
  preferMiniRpcForPackAudit: true,
});
assert(miniPack.provenance.preferAttachedMiniRpc === true, "mini audit flag on desk walk export");
assert(miniPack.provenance.packAuditRpc === "http://127.0.0.1:8545", "pack audit rpc stamped");

if (fail) process.exit(1);
console.log("smoke-desk-walk-author: ok");