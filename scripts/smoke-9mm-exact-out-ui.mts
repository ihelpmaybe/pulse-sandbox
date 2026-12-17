/**
 * 9mm V2 exact-out UI wiring + quoteNineMmV2ExactOut / prepareNineMmV2ExactOutPlan round-trip.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Address } from "viem";
import {
  NINE_MM_V2_ROUTER,
  parseAmount,
  quoteNineMmV2ExactOut,
  tradeableCoins,
} from "../src/chain/nineMm.ts";
import { prepareNineMmV2ExactOutPlan } from "../src/chain/actions/nineMmSwap.ts";
import { maxExactOutInput } from "../src/chain/pulsexExactOut.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TEST_RECIPIENT =
  "0x1111111111111111111111111111111111111111" as const satisfies Address;
const DEFAULT_RPC =
  process.env.PULSE_RPC_URL?.trim() || "https://rpc.pulsechain.com";

let fail = 0;
function ok(label: string): void {
  console.log(`ok · ${label}`);
}
function bad(label: string, detail: string): void {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

const coins = tradeableCoins();
const pls = coins.find((c) => c.id === "pls");
const hex = coins.find((c) => c.id === "hex");
if (!pls || !hex) {
  bad("coins", "missing pls or hex in tradeableCoins()");
  process.exit(1);
}

// 1. Static UI wiring checks on NineMmQuotePanel & useNineMmSwapSign
const panelSrc = readFileSync(
  join(ROOT, "src/ui/NineMmQuotePanel.tsx"),
  "utf8",
);
const hookSrc = readFileSync(
  join(ROOT, "src/ui/useNineMmSwapSign.ts"),
  "utf8",
);

const panelLines = panelSrc.split(/\r?\n/).length;
const hookLines = hookSrc.split(/\r?\n/).length;
if (panelLines >= 450) bad("line-cap", `NineMmQuotePanel.tsx is ${panelLines} lines`);
else ok(`NineMmQuotePanel.tsx · ${panelLines} lines (<450)`);
if (hookLines >= 450) bad("line-cap", `useNineMmSwapSign.ts is ${hookLines} lines`);
else ok(`useNineMmSwapSign.ts · ${hookLines} lines (<450)`);

for (const [name, src, tokens] of [
  [
    "NineMmQuotePanel.tsx",
    panelSrc,
    [
      "quoteNineMmV2ExactOut",
      "swapMode={swapMode}",
      "quoteIn={quoteIn}",
      "mountedRef",
      "quoteReqIdRef",
    ],
  ],
  [
    "useNineMmSwapSign.ts",
    hookSrc,
    [
      "quoteNineMmV2ExactOut",
      "prepareNineMmV2ExactOutPlan",
      "mountedRef",
      "reqIdRef",
      "pendingSpendCap",
    ],
  ],
] as const) {
  for (const tok of tokens) {
    if (!src.includes(tok)) bad(name, `missing ${tok}`);
    else ok(`${name} · ${tok}`);
  }
}

// 2. Unit checks on prepareNineMmV2ExactOutPlan (native-in, ERC-20-in, guards)
const sameErr = prepareNineMmV2ExactOutPlan({
  tokenIn: pls,
  tokenOut: pls,
  amountOutHuman: "10",
  amountIn: 1_000_000n,
  recipient: TEST_RECIPIENT,
  slippageBps: 100,
});
if (!("error" in sameErr)) bad("guard:same-token", "expected error");
else ok(`guard:same-token · ${sameErr.error}`);

const zeroErr = prepareNineMmV2ExactOutPlan({
  tokenIn: pls,
  tokenOut: hex,
  amountOutHuman: "0",
  amountIn: 1_000_000n,
  recipient: TEST_RECIPIENT,
  slippageBps: 100,
});
if (!("error" in zeroErr)) bad("guard:zero-out", "expected error");
else ok(`guard:zero-out · ${zeroErr.error}`);

const erc20Plan = prepareNineMmV2ExactOutPlan({
  tokenIn: hex,
  tokenOut: pls,
  amountOutHuman: "100",
  amountIn: 500_000_000n,
  recipient: TEST_RECIPIENT,
  slippageBps: 100,
});
if ("error" in erc20Plan) {
  bad("plan:erc20-in", erc20Plan.error);
} else if (
  erc20Plan.steps.length !== 2 ||
  erc20Plan.steps[0]?.to?.toLowerCase() !== hex.address.toLowerCase() ||
  erc20Plan.steps[1]?.to?.toLowerCase() !== NINE_MM_V2_ROUTER.toLowerCase()
) {
  bad("plan:erc20-in", "unexpected approve/swap step targets");
} else {
  ok("plan:erc20-in · approve + 9mm V2 router step");
}

// 3. Live RPC round-trip: quoteNineMmV2ExactOut -> prepareNineMmV2ExactOutPlan
const wantHexHuman = "10";
const wantHexWei = parseAmount(wantHexHuman, hex.decimals);
if (!wantHexWei || wantHexWei <= 0n) {
  bad("parseAmount", "failed to parse test amount");
  process.exit(1);
}

const live = await quoteNineMmV2ExactOut(DEFAULT_RPC, pls, hex, wantHexWei);
if (!live.ok) {
  bad("live:quoteNineMmV2ExactOut", live.error);
} else {
  ok(`live:quoteNineMmV2ExactOut · PLS->${wantHexHuman} HEX need ${live.amountIn} wei (${live.hint})`);
  const plan = prepareNineMmV2ExactOutPlan({
    tokenIn: pls,
    tokenOut: hex,
    amountOutHuman: wantHexHuman,
    amountIn: live.amountIn,
    recipient: TEST_RECIPIENT,
    slippageBps: 100,
  });
  if ("error" in plan) {
    bad("live:prepareNineMmV2ExactOutPlan", plan.error);
  } else {
    const swapStep = plan.steps[plan.steps.length - 1];
    const expectedMax = maxExactOutInput(live.amountIn, 100);
    if (
      plan.steps.length !== 1 ||
      swapStep?.to?.toLowerCase() !== NINE_MM_V2_ROUTER.toLowerCase() ||
      swapStep?.value !== expectedMax
    ) {
      bad(
        "live:prepareNineMmV2ExactOutPlan",
        `step mismatch: steps=${plan.steps.length} to=${swapStep?.to} value=${swapStep?.value} expectedMax=${expectedMax}`,
      );
    } else {
      ok(
        `live:prepareNineMmV2ExactOutPlan · 1 step -> ${NINE_MM_V2_ROUTER.slice(0, 10)}… value=${swapStep.value} wei`,
      );
    }
  }
}

if (fail) process.exit(1);
console.log("smoke-9mm-exact-out-ui · pass");
