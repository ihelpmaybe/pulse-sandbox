import assert from "node:assert/strict";
import { decodeFunctionData, erc20Abi } from "viem";
import { preparePulsexExactInPlan } from "../src/chain/actions/pulsexSwap.ts";
import { PULSE_COINS } from "../src/modules/coins.ts";

const tokenIn = PULSE_COINS.find((coin) => coin.id === "wpls");
const tokenOut = PULSE_COINS.find((coin) => coin.id === "hex");
assert(tokenIn && tokenOut);
const v2 = "0x165C3410fC91EF562C50559f7d2289fEbed552d9";
const custom = "0x0000000000000000000000000000000000000001";

for (const router of [v2, custom] as const) {
  const plan = preparePulsexExactInPlan({
    tokenIn, tokenOut, amountInHuman: "1", amountOut: 100n,
    recipient: "0x0000000000000000000000000000000000000002",
    slippageBps: 100, router,
  });
  assert(!("error" in plan));
  const [approval, swap] = plan.steps;
  const decoded = decodeFunctionData({ abi: erc20Abi, data: approval.data });
  assert.equal(decoded.functionName, "approve");
  assert.equal(String(decoded.args?.[0]).toLowerCase(), router.toLowerCase());
  assert.equal(swap.to?.toLowerCase(), router.toLowerCase());
  const venue = router === v2 ? "PulseX V2 Router02" : `custom router ${router}`;
  assert.equal(approval.label, `Approve ${tokenIn.symbol} for ${venue}`);
}
