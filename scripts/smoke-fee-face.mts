/**
 * feeFaceFromLegs must surface wei/USD gas when present — not only "+gas" or "~0.000".
 */
import { feeFaceFromLegs, feeFacePreferLive } from "../src/fees/feeFace.ts";
import type { FeeLeg } from "../src/fees/types.ts";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    console.error(`smoke-fee-face: FAIL ${msg}`);
    process.exit(1);
  }
}

const weiLegs: FeeLeg[] = [
  {
    id: "g1",
    kind: "gas",
    flatWei: (10n ** 14n).toString(), // 0.0001 PLS-scale
    label: "Pulse gas",
    source: "estimate",
  },
];
const weiFace = feeFaceFromLegs(weiLegs);
assert(weiFace && !weiFace.includes("+gas"), `wei face got ${weiFace}`);
assert(/gas/i.test(weiFace), `wei face missing gas word: ${weiFace}`);
assert(weiFace === "~0.0001 PLS gas", `0.0001 PLS wei face got ${weiFace}`);

const largerWeiFace = feeFaceFromLegs([
  { id: "g-med", kind: "gas", flatWei: (8n * 10n ** 15n).toString(), label: "Swap gas", source: "estimate" },
]);
assert(largerWeiFace === "~0.008 PLS gas", `0.008 PLS wei face got ${largerWeiFace}`);

const plsWholeFace = feeFaceFromLegs([
  { id: "g-big", kind: "gas", flatWei: (65n * 10n ** 18n).toString(), label: "Swap gas", source: "estimate" },
]);
assert(plsWholeFace === "~65 PLS gas", `65 PLS wei face got ${plsWholeFace}`);

const usdLegs: FeeLeg[] = [
  {
    id: "g2",
    kind: "gas",
    flatUsd: 1.25,
    label: "Pulse gas",
    source: "estimate",
  },
];
const usdFace = feeFaceFromLegs(usdLegs);
assert(usdFace === "~$1.25 gas", `usd face got ${usdFace}`);

// Sub-cent gas USD must not truncate to $0.00.
const subCentFace = feeFaceFromLegs([
  { id: "g-sub", kind: "gas", flatUsd: 0.002, label: "Pulse gas", source: "estimate" },
]);
assert(subCentFace === "~$0.002 gas", `sub-cent usd face got ${subCentFace}`);

const tinyUsdFace = feeFaceFromLegs([
  { id: "g-tiny", kind: "gas", flatUsd: 0.00001, label: "Pulse gas", source: "estimate" },
]);
assert(tinyUsdFace === "~<$0.0001 gas", `tiny usd face got ${tinyUsdFace}`);

// Multiple gas legs sum cleanly and do not double-count legs that carry both flatUsd and flatWei.
const multiWeiFace = feeFaceFromLegs([
  { id: "g-a", kind: "gas", flatWei: (2n * 10n ** 15n).toString(), label: "Approve", source: "estimate" },
  { id: "g-s", kind: "gas", flatWei: (6n * 10n ** 15n).toString(), label: "Swap", source: "estimate" },
]);
assert(multiWeiFace === "~0.008 PLS gas", `summed wei face got ${multiWeiFace}`);

const multiUsdPlusBare = feeFaceFromLegs([
  {
    id: "g-pls",
    kind: "gas",
    flatUsd: 0.5,
    flatWei: (65n * 10n ** 18n).toString(),
    label: "Pulse gas",
    source: "estimate",
  },
  { id: "g-pls2", kind: "gas", flatUsd: 0.75, label: "Pulse gas 2", source: "estimate" },
  { id: "g-eth", kind: "gas", label: "Ethereum gas", source: "manual" },
]);
assert(multiUsdPlusBare === "~$1.25 gas · +gas", `multi gas + bare face got ${multiUsdPlusBare}`);

const bare: FeeLeg[] = [{ id: "g3", kind: "gas", label: "unknown", source: "manual" }];
assert(feeFaceFromLegs(bare) === "+gas", `bare got ${feeFaceFromLegs(bare)}`);

assert(feeFacePreferLive("0.3%", -0) === "0% live", `negative zero live face got ${feeFacePreferLive("0.3%", -0)}`);

console.log("smoke-fee-face: OK", { weiFace, largerWeiFace, usdFace, subCentFace, multiUsdPlusBare });
