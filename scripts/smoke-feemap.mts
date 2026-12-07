import {
  buildTotalGasNote,
  computeCorridor,
  flatUsdToWei,
} from "../src/fees/compute.ts";
import { FEE_SCHEMA_VERSION } from "../src/fees/types.ts";

let failed = false;
function assert(cond: boolean, msg: string): void {
  if (!cond) {
    console.error("FAIL:", msg);
    failed = true;
  }
}

console.log("8usd@1", flatUsdToWei(8, 1, 18)?.toString());

const onrampHop = {
  id: "hop-cb",
  label: "Coinbase",
  role: "onramp" as const,
  legs: [
    {
      id: "s",
      label: "spread",
      kind: "pct" as const,
      bps: 90,
      source: "manual" as const,
    },
    {
      id: "w",
      label: "withdraw",
      kind: "flat" as const,
      flatUsd: 8,
      source: "estimate" as const,
    },
  ],
};

const singleCorridor = {
  id: "t-single",
  label: "onramp only",
  schemaVersion: FEE_SCHEMA_VERSION,
  amountInDecimals: 18,
  planningPriceUsd: 1,
  hops: [onrampHop],
};

const amount = 1000n * 10n ** 18n;
const singleOut = computeCorridor(singleCorridor, amount);
console.log("single fee", Number(singleOut.totalCostBaseApprox) / 1e18);
console.log("single out", Number(singleOut.amountOutApprox) / 1e18);

const multiCorridor = {
  id: "t-multi",
  label: "onramp + bridge",
  schemaVersion: FEE_SCHEMA_VERSION,
  amountInDecimals: 18,
  planningPriceUsd: 1,
  gasPlanningWei: "2100000000000000",
  hops: [
    onrampHop,
    {
      id: "hop-bridge-in",
      label: "OmniBridge",
      role: "bridge" as const,
      legs: [
        {
          id: "protocol",
          label: "protocol",
          kind: "pct" as const,
          bps: 0,
          source: "manual" as const,
        },
        {
          id: "eth-gas",
          label: "Ethereum gas",
          kind: "gas" as const,
          source: "manual" as const,
          note: "approve + lock",
        },
      ],
    },
    {
      id: "hop-dex",
      label: "PulseX",
      role: "dex" as const,
      legs: [
        {
          id: "pool",
          label: "pool",
          kind: "pct" as const,
          bps: 30,
          source: "manual" as const,
        },
      ],
    },
  ],
};

const multiOut = computeCorridor(multiCorridor, amount);
console.log("multi hops", multiOut.hopsOut.length);
console.log("multi warnings", multiOut.warnings.join(" | "));

const gasWarnings: string[] = [];
const gasNote = buildTotalGasNote(multiCorridor, gasWarnings);
console.log("gas note", gasNote);
console.log("gas warnings", gasWarnings.join(" | "));

assert(multiOut.hopsOut.length === 3, "expect three hop outputs");
assert(
  multiOut.warnings.some((w) => w.includes("gas planning")),
  "expect gasPlanningWei warning on corridor",
);
assert(
  gasNote.includes("explicit gas legs") || gasNote.includes("role guesses"),
  "buildTotalGasNote should summarize gas",
);
assert(
  singleOut.amountOutApprox > multiOut.amountOutApprox,
  "extra hops should reduce notional",
);

if (failed) {
  process.exit(1);
}
console.log("smoke-feemap ok");