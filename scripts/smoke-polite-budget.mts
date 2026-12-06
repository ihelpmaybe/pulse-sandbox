/**
 * Local polite host-budget trip — no network, no 60s sleep.
 * Fills the 10/60s window, then asserts the next wait increments hostWait.
 */
import assert from "node:assert/strict";
import {
  fillRpcHostBudgetForTest,
  politeStats,
  waitRpcHostBudget,
  sleep,
} from "../src/lib/polite.ts";
import { pingHttpRpc } from "../src/lib/rpcPing.ts";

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
const available = "http://127.0.0.1:8545";
const methods: string[] = [];
let height = 42;
globalThis.fetch = async (input, init) => {
  if (String(input) !== `/rpc-proxy?url=${encodeURIComponent(available)}`) {
    throw new Error("Unexpected proxy destination");
  }
  const { method } = JSON.parse(String(init?.body));
  methods.push(method);
  return Response.json({ result: method === "eth_chainId" ? "0x171" : `0x${height.toString(16)}` });
};
for (let i = 0; i < 4; i++) void pingHttpRpc(`${FAKE}/${i}`);
const burst = Promise.all(Array.from({ length: 12 }, () => pingHttpRpc(available)));
const results = await Promise.race([burst, sleep(1000).then(() => null)]);
if (!results?.every(ping => ping.ok && ping.height === 42) || methods.join(",") !== "eth_chainId,eth_blockNumber") {
  console.error("FAIL available host could not finish its probe while another host waited");
  process.exit(1);
}
height++;
const [fresh, wrongChain] = await Promise.all([pingHttpRpc(available), pingHttpRpc(available, 1)]);
assert.equal(fresh.height, 43);
assert.equal(wrongChain.ok, false);
assert.equal(wrongChain.chainId, 369);
assert.equal(methods.length, 5);
console.log("12 simultaneous local probes used two RPC calls; the next probe read height 43.");
console.log("smoke-polite-budget: pass (available host reached height 42 with four throttled probes)");
/** Pending waitRpcHostBudget holds the event loop ~60s — exit now. */
process.exit(0);
