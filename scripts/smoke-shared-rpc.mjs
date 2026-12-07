/**
 * Shared packs must not offer a baked public RPC for every viewer.
 * Run: node scripts/smoke-shared-rpc.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const poster = readFileSync(path.join(root, "src/ui/WalkPackPoster.tsx"), "utf8");
assert.ok(!poster.includes('value="public"'), "no public RPC option");
assert.ok(!/source === \"public\"/.test(poster), "no public source branch");
assert.ok(poster.includes("not one public URL"), "honesty copy");
assert.ok(poster.includes("LOCAL_RPC_URL"), "mini path remains");

console.log("smoke-shared-rpc: ok");
