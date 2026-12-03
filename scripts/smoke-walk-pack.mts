/**
 * Walk pack allowlist + hash stability smoke.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WalkPackPosterFromV1 } from "../src/ui/WalkPackPoster.tsx";
import {
  validateWalkPack,
  rejectUnknownWalkKinds,
  builtinCexWalkPack,
} from "../src/modules/walkPack.ts";
import { stableJsonStringify } from "../src/lib/packHash.ts";
import { ROUTE_WALK_STEPS } from "../src/modules/route-walk.ts";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const fixtures = path.join(root, "lab/walks/fixtures");

let fail = 0;
function assert(cond: boolean, msg: string): void {
  if (!cond) {
    fail += 1;
    console.error(`smoke-walk-pack: FAIL ${msg}`);
  }
}

function main(): void {
  const cexPath = path.join(fixtures, "walk-pack-cex-v1.json");
  const badPath = path.join(fixtures, "walk-pack-malicious-kinds.json");
  const cexRaw = JSON.parse(fs.readFileSync(cexPath, "utf8"));
  const badRaw = JSON.parse(fs.readFileSync(badPath, "utf8"));

  const cex = validateWalkPack(cexRaw);
  assert(cex !== null, "cex fixture validates");
  assert(cex?.walk.steps.length === ROUTE_WALK_STEPS.length, "cex step count");

  const h1 = stableJsonStringify(cexRaw);
  const h2 = stableJsonStringify(JSON.parse(fs.readFileSync(cexPath, "utf8")));
  assert(h1 === h2, "cex hash stable on re-read");

  assert(rejectUnknownWalkKinds(badRaw.walk.steps) !== null, "malicious kind rejected");
  assert(validateWalkPack(badRaw) === null, "malicious pack invalid");
  const mislabeled = fs.readFileSync(path.join(fixtures, "walk-pack-mislabeled-desk.json"), "utf8");
  assert(validateWalkPack(JSON.parse(mislabeled)) === null, "desk snapshot rejected as walk pack");

  const built = builtinCexWalkPack();
  const poster = renderToStaticMarkup(createElement(WalkPackPosterFromV1, { pack: built }));
  assert((poster.match(/<li\b/g) ?? []).length === built.walk.steps.length, "all steps shown");
  assert(!/<(?:button|form|a|input)\b/i.test(poster), "imported steps are view-only");
  assert(built.walk.id === "route-walk-cex", "builtin id");

  if (fail) process.exit(1);
  console.log("smoke-walk-pack: ok");
}

main();
