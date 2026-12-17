import type { Node } from "@xyflow/react";
import {
  buildTotalGasNote,
  computeCorridor,
  computeProfit,
  flatUsdToWei,
} from "../src/fees/compute.ts";
import { applyGasHintToCorridor } from "../src/fees/gasHintApply.ts";
import { collectInboundQuoteCompare } from "../src/fees/inboundQuoteCompare.ts";
import { parseCorridorImportPayload } from "../src/fees/corridorStorage.ts";
import { FEE_SCHEMA_VERSION, type Corridor } from "../src/fees/types.ts";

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

// 1. Negative amountInBase clamps to 0 even with zero hops.
const negOut = computeCorridor(
  {
    id: "t-neg",
    label: "empty",
    schemaVersion: FEE_SCHEMA_VERSION,
    hops: [],
  },
  -50n,
);
assert(negOut.amountOutApprox === 0n, "negative amountInBase must clamp to 0n");
assert(
  negOut.warnings.some((w) => w.includes("clamped to 0")),
  "negative amountInBase must emit clamp warning",
);

// 2. Gas unit safety: 6-dec USDC corridor with 18-dec PLS flatWei + flatUsd must use flatUsd, never mix wei.
const usdcGasCorridor: Corridor = {
  id: "t-usdc-gas",
  label: "USDC gas unit check",
  schemaVersion: FEE_SCHEMA_VERSION,
  amountInDecimals: 6,
  planningPriceUsd: 1,
  hops: [
    {
      id: "hop-usdc-dex",
      label: "PulseX",
      role: "dex",
      legs: [
        {
          id: "g-both",
          label: "Gas (hint)",
          kind: "gas",
          flatWei: (65n * 10n ** 18n).toString(),
          flatUsd: 0.002,
          source: "estimate",
        },
        {
          id: "g-wei-only",
          label: "Pulse gas raw",
          kind: "gas",
          flatWei: (65n * 10n ** 18n).toString(),
          source: "estimate",
        },
      ],
    },
  ],
};
const usdcGasOut = computeCorridor(usdcGasCorridor, 1000n * 10n ** 6n);
assert(
  usdcGasOut.totalCostBaseApprox === 2000n,
  `USDC gas cost should be 2000 micro-USDC ($0.002), got ${usdcGasOut.totalCostBaseApprox.toString()}`,
);
assert(
  usdcGasOut.warnings.some((w) => w.includes("not added to 6-dec")),
  "wei-only native gas on 6-dec corridor should warn instead of polluting total",
);

// 3. Fractional bps (0.5 bps) preserved & >10000 bps clamped to 100%.
const bpsEdgeCorridor: Corridor = {
  id: "t-bps-edge",
  label: "bps edges",
  schemaVersion: FEE_SCHEMA_VERSION,
  amountInDecimals: 6,
  planningPriceUsd: 1,
  hops: [
    {
      id: "h-frac",
      label: "Frac",
      role: "dex",
      legs: [{ id: "l-half", label: "half bps", kind: "pct", bps: 0.5, source: "manual" }],
    },
  ],
};
const fracOut = computeCorridor(bpsEdgeCorridor, 100_000n * 10n ** 6n);
assert(
  fracOut.totalCostBaseApprox === 5n * 10n ** 6n,
  `0.5 bps of 100k should be 5 units, got ${fracOut.totalCostBaseApprox.toString()}`,
);

const over100Out = computeCorridor(
  {
    id: "t-over100",
    label: "over 100%",
    schemaVersion: FEE_SCHEMA_VERSION,
    hops: [
      {
        id: "h-over",
        label: "Over",
        role: "other",
        legs: [{ id: "l-over", label: "bad bps", kind: "pct", bps: 15_000, source: "manual" }],
      },
    ],
  },
  1000n,
);
assert(
  over100Out.totalCostBaseApprox === 1000n && over100Out.amountOutApprox === 0n,
  `>10000 bps should clamp to 100%, got cost=${over100Out.totalCostBaseApprox} out=${over100Out.amountOutApprox}`,
);

// 4. Slippage-only hop with includeSlippageLegs: false must omit slippage.
const slipOnlyOut = computeCorridor(
  {
    id: "t-slip-only",
    label: "slip only",
    schemaVersion: FEE_SCHEMA_VERSION,
    includeSlippageLegs: false,
    hops: [
      {
        id: "h-slip",
        label: "Slippage",
        role: "dex",
        legs: [{ id: "l-slip", label: "slip", kind: "slippage", bps: 100, source: "estimate" }],
      },
    ],
  },
  10_000n,
);
assert(
  slipOnlyOut.totalCostBaseApprox === 0n && slipOnlyOut.amountOutApprox === 10_000n,
  "slippage-only hop must deduct 0 when includeSlippageLegs is false",
);

// 5. Whitespace liveStamp must not match 0n notional.
const wsStampOut = computeCorridor(
  {
    id: "t-ws-stamp",
    label: "ws stamp",
    schemaVersion: FEE_SCHEMA_VERSION,
    hops: [
      {
        id: "h-ws",
        label: "DEX",
        role: "dex",
        legs: [{ id: "l-p", label: "pool", kind: "pct", bps: 30, source: "manual" }],
        liveStamp: { amountInWei: "   ", amountOutWei: "9999" },
      },
    ],
  },
  0n,
);
assert(
  wsStampOut.amountOutApprox === 0n,
  `whitespace liveStamp must not mint output on 0n notional, got ${wsStampOut.amountOutApprox}`,
);

// 6. applyGasHintToCorridor: refresh in-place (no duplicate Gas (hint) legs) + skip Ethereum gas legs.
const bridgeAndDex: Corridor = {
  id: "t-gas-hint",
  label: "bridge + dex",
  schemaVersion: FEE_SCHEMA_VERSION,
  hops: [
    {
      id: "hop-bridge",
      label: "OmniBridge",
      role: "bridge",
      legs: [
        { id: "official-in-eth-gas", label: "Ethereum gas", kind: "gas", source: "manual" },
      ],
    },
    {
      id: "hop-dex",
      label: "PulseX",
      role: "dex",
      legs: [{ id: "pool", label: "pool", kind: "pct", bps: 29, source: "manual" }],
    },
  ],
};
const snap1 = {
  ok: true as const,
  gasPriceWei: 1_000_000_000_000_000n,
  gasPriceLabel: "1,000,000 beat",
  simpleCostWei: 65n * 10n ** 18n,
  simpleCostLabel: "65.0000",
};
const snap2 = {
  ...snap1,
  gasPriceLabel: "2,000,000 beat",
  simpleCostWei: 130n * 10n ** 18n,
  simpleCostLabel: "130.0000",
};
const afterGas1 = applyGasHintToCorridor(bridgeAndDex, snap1, { priceUsd: 0.00005, source: "DEX quote" });
const afterGas2 = applyGasHintToCorridor(afterGas1, snap2, { priceUsd: 0.00005, source: "DEX quote" });
const ethGasAfter = afterGas2.hops[0]!.legs.find((l) => l.id === "official-in-eth-gas");
const dexGasLegs = afterGas2.hops[1]!.legs.filter((l) => l.kind === "gas");
assert(!ethGasAfter?.flatWei && !ethGasAfter?.flatUsd, "Pulse gas hint must not overwrite Ethereum gas leg");
assert(dexGasLegs.length === 1, `second gas hint must refresh in place, got ${dexGasLegs.length} legs`);
assert(
  dexGasLegs[0]?.flatWei === (130n * 10n ** 18n).toString(),
  "second gas hint must update existing hint flatWei",
);

// 7. computeProfit respects includeSlippageLegs=false on entry/exit and computes USD profit accurately.
const profitOut = computeProfit({
  amountInBase: 1000n * 10n ** 18n,
  entryPriceUsd: 1,
  exitPriceUsd: 2,
  corridor: {
    id: "t-profit",
    label: "profit",
    schemaVersion: FEE_SCHEMA_VERSION,
    amountInDecimals: 18,
    includeSlippageLegs: false,
    entry: {
      legs: [{ id: "e-slip", label: "entry slip", kind: "slippage", bps: 500, source: "estimate" }],
    },
    hops: [],
    exit: {
      legs: [{ id: "x-slip", label: "exit slip", kind: "slippage", bps: 500, source: "estimate" }],
    },
  },
});
assert(
  profitOut.amountOutApprox === 1000n * 10n ** 18n && profitOut.profitUsdApprox === 1000,
  `computeProfit should honor includeSlippageLegs=false on entry/exit, got profit=${profitOut.profitUsdApprox}`,
);

// 8. collectInboundQuoteCompare: integer human "1000" beats fractional human "995.50" even when Liberty has 18-dec wei.
const now = Date.now();
const compareNodes: Node[] = [
  {
    id: "entry-liberty",
    type: "liberty",
    position: { x: 0, y: 0 },
    data: {
      lastQuote: {
        at: now,
        destHuman: "995.50",
        destAmountWei: (9955n * 10n ** 17n).toString(),
        protocolPct: 0.3,
        routeType: "swap",
        venueId: "liberty",
      },
    },
  },
  {
    id: "entry-rubic",
    type: "entry-door",
    position: { x: 0, y: 0 },
    data: {
      venueId: "rubic",
      venueLabel: "Rubic",
      lastQuote: {
        at: now,
        amountIn: "1000",
        destAmount: "1000",
        percentFee: 0.2,
        providerType: "cex",
      },
    },
  },
];
const cmp = collectInboundQuoteCompare(compareNodes);
assert(
  cmp.rows.length === 2 && cmp.rows[0]?.venue === "Rubic" && cmp.rows[0]?.isBest === true,
  `Rubic 1000 human must beat Liberty 995.50 human (not lose to 18-dec wei), got ${JSON.stringify(cmp.rows.map((r) => [r.venue, r.destLabel, r.isBest]))}`,
);

// 9. parseCorridorImportPayload rejects invalid leg kind and sanitizes bad decimals.
assert(
  parseCorridorImportPayload({
    id: "bad",
    label: "bad",
    hops: [{ id: "h1", label: "H1", legs: [{ id: "l1", label: "L1", kind: "bogus" }] }],
  }) === null,
  "parseCorridorImportPayload must reject unknown leg kind",
);
const sanitized = parseCorridorImportPayload({
  id: "ok",
  label: "ok",
  amountInDecimals: -5,
  hops: [{ id: "h1", label: "H1", role: "other", legs: [] }],
});
assert(
  sanitized !== null && sanitized.amountInDecimals === 18,
  "parseCorridorImportPayload must sanitize invalid amountInDecimals to 18",
);

if (failed) {
  process.exit(1);
}
console.log("smoke-feemap ok");