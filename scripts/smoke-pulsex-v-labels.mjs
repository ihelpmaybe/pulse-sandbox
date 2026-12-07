/**
 * PulseX V2 / V1 labeled — shelf + venue + LP face.
 * Run: node scripts/smoke-pulsex-v-labels.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const trade = readFileSync(path.join(root, "src/modules/trade.ts"), "utf8");
assert.ok(trade.includes('label: "PulseX V2"'), "venue label V2");
assert.ok(trade.includes("V1 is a separate link"), "venue law separates V1");

const shelf = readFileSync(path.join(root, "src/modules/registryShelf.ts"), "utf8");
assert.ok(shelf.includes('label: "PulseX V2"'), "shelf PulseX V2");
assert.ok(shelf.includes('label: "PulseX LP V2"'), "shelf LP V2");

const lp = readFileSync(path.join(root, "src/modules/pulsex-lp.ts"), "utf8");
assert.ok(lp.includes('label: "PulseX LP V2"'), "LP module V2");

const node = readFileSync(path.join(root, "src/TradeNode.tsx"), "utf8");
assert.ok(node.includes("v1.pulsex.com (V1 · not this router)"), "V1 external labeled");
assert.ok(node.includes("app.pulsex.com (V2)"), "V2 site labeled");

const atlas = readFileSync(
  path.join(root, "src/modules/ecosystemCatalogAtlas.ts"),
  "utf8",
);
assert.ok(atlas.includes('label: "PulseX V1"'), "atlas keeps V1 door");
assert.ok(atlas.includes("not the desk V2 Router02"), "atlas V1 note");

console.log("smoke-pulsex-v-labels: ok");
