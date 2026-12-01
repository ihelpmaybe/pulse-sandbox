/**
 * Local polite host-budget trip — no network, no 60s sleep.
 * Fills the 10/60s window, then asserts the next wait increments hostWait.
 */
import {
  fillRpcHostBudgetForTest,
  politeStats,
  waitRpcHostBudget,
  sleep,
} from "../src/lib/polite.ts";

const FAKE = "https://polite-budget-smoke.invalid/rpc";

fillRpcHostBudgetForTest(FAKE);
const before = politeStats().hostWait;

const raced = await Promise.race([
  waitRpcHostBudget(FAKE).then(() => "done" as const),
  sleep(80).then(() => "waiting" as const),
]);

const after = politeStats().hostWait;
const gained = after - before;

if (raced !== "waiting" || gained < 1) {
  console.error(
    `FAIL politeRejects/hostWait trip (raced=${raced}, hostWait ${before} → ${after})`,
  );
  process.exit(1);
}

console.log(
  `politeRejects (hostWait): +${gained} · before ${before} after ${after}`,
);
console.log("smoke-polite-budget: pass");
/** Pending waitRpcHostBudget holds the event loop ~60s — exit now. */
process.exit(0);
