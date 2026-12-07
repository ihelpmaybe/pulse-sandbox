/**
 * Day-one network face = Pulse + Ethereum only.
 * Run: node scripts/smoke-no-l2-sprawl.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const chains = readFileSync(path.join(root, "src/modules/desk-chains.ts"), "utf8");
assert.ok(chains.includes("DESK_FOCUS_CHAIN_IDS"), "focus ids exported");
assert.ok(chains.includes("isDeskFocusChain"), "focus helper");
assert.ok(chains.includes("fullCatalog"), "fullCatalog opt-in");
assert.ok(chains.includes("no every-L2 sprawl") || chains.includes("every-L2 sprawl"), "sprawl law in comment");

const network = readFileSync(path.join(root, "src/NetworkNode.tsx"), "utf8");
assert.ok(network.includes("fullCatalog"), "network opt-in");
assert.ok(network.includes("no every-L2 sprawl"), "network face copy");
assert.ok(network.includes("Show full EVM catalog"), "advanced checkbox");

console.log("smoke-no-l2-sprawl: ok");
