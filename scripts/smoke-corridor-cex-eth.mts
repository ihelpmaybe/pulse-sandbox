/**
 * CEX + Ethereum on desk → no CEX→Bridge fallback edges (must hop ETH).
 */
import {
  CORRIDOR_BRIDGE_ID,
  CORRIDOR_ETH_ID,
  CORRIDOR_ONRAMP_ID,
  corridorEdgesForDesk,
  mergeCorridorEdges,
} from "../src/fees/corridorEdges.ts";

let fail = 0;
function bad(msg: string) {
  fail += 1;
  console.error(`smoke-corridor-cex-eth: FAIL ${msg}`);
}

const kraken = "entry-kraken";
const coinbaseBridge = `e-${CORRIDOR_ONRAMP_ID}-bridge`;
const krakenBridge = `e-${kraken}-bridge`;
const coinbaseEth = `e-${CORRIDOR_ONRAMP_ID}-eth`;
const krakenEth = `e-${kraken}-eth`;

const withEth = new Set([
  CORRIDOR_ONRAMP_ID,
  kraken,
  CORRIDOR_ETH_ID,
  CORRIDOR_BRIDGE_ID,
]);
const edgesEth = corridorEdgesForDesk(withEth);
const idsEth = new Set(edgesEth.map((e) => e.id));

if (!idsEth.has(coinbaseEth)) bad(`missing ${coinbaseEth}`);
if (!idsEth.has(krakenEth)) bad(`missing ${krakenEth}`);
if (!idsEth.has("e-eth-bridge")) bad("missing e-eth-bridge");
if (idsEth.has(coinbaseBridge)) bad(`${coinbaseBridge} must skip when ETH present`);
if (idsEth.has(krakenBridge)) bad(`${krakenBridge} must skip when ETH present`);

const merged = mergeCorridorEdges([], withEth);
if (merged.some((e) => e.id === coinbaseBridge || e.id === krakenBridge)) {
  bad("mergeCorridorEdges still emitted CEX→bridge with ETH");
}

const noEth = new Set([CORRIDOR_ONRAMP_ID, CORRIDOR_BRIDGE_ID]);
const edgesNoEth = corridorEdgesForDesk(noEth);
if (!edgesNoEth.some((e) => e.id === coinbaseBridge)) {
  bad(`${coinbaseBridge} should exist when ETH absent`);
}

if (fail) process.exit(1);
console.log(
  "smoke-corridor-cex-eth: OK CEX→ETH→bridge when ETH on desk; fallback only without ETH",
);
