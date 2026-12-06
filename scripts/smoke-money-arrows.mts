/**
 * Money-arrow earn stack — hours-001 contract map + tokentx hint helpers.
 * No RPC / Blockscout; pure desk logic.
 */
import type { Node } from "@xyflow/react";
import { CORRIDOR_BRIDGE_ID, CORRIDOR_ETH_ID, mergeCorridorEdges } from "../src/fees/corridorEdges.ts";
import { dependsOnUnboundSigner } from "../src/desk/useMoneyArrows.ts";
import {
  edgeFlowSymbol,
  edgeHandMoved,
  latestMoneyMove,
  missingSignerProtocolEdges,
  moneyArrowFetchHints,
  moneyEdgeId,
} from "../src/desk/moneyArrow.ts";
import {
  EARN_PROTOCOL_IDS,
  earnProtocolHasContract,
  isProtocolContractId,
  isSignerCardId,
  nodeMoneyAddress,
} from "../src/desk/nodeMoneyAddress.ts";

const DESK = "0x1111111111111111111111111111111111111111";
const ADDR = /^0x[a-f0-9]{40}$/;

let fail = 0;

function ok(label: string): void {
  console.log(`ok · ${label}`);
}
function bad(label: string, detail: string): void {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

for (const id of EARN_PROTOCOL_IDS) {
  if (!earnProtocolHasContract(id)) {
    bad("earn contract map", id);
    continue;
  }
  if (!isProtocolContractId(id)) bad("isProtocol", id);
  const node: Node = { id, type: "default", position: { x: 0, y: 0 }, data: {} };
  const addr = nodeMoneyAddress(node, DESK);
  if (!addr || !ADDR.test(addr)) bad("nodeMoneyAddress", `${id} → ${addr}`);
  else ok(`pin · ${id}`);
}

const trezor: Node = {
  id: "trezor-wallet",
  type: "trezor-wallet",
  position: { x: 0, y: 0 },
  data: {},
};
if (!isSignerCardId("trezor-wallet")) bad("trezor signer", "trezor-wallet");
if (nodeMoneyAddress(trezor, DESK)?.toLowerCase() !== DESK.toLowerCase()) {
  bad("trezor → desk address", nodeMoneyAddress(trezor, DESK) ?? "null");
}

const missing = missingSignerProtocolEdges(
  [
    trezor,
    { id: "lend-liquidloans", type: "default", position: { x: 0, y: 0 }, data: {} },
  ],
  [],
  {
    isSigner: isSignerCardId,
    isProtocol: isProtocolContractId,
    hasAddress: (id) => {
      if (id === "trezor-wallet") return true;
      return earnProtocolHasContract(id);
    },
  },
);
const wantId = moneyEdgeId("trezor-wallet", "lend-liquidloans");
const unbound = new Set([trezor.id]);
const arrow = { id: wantId, source: trezor.id, target: "lend-liquidloans", data: { money: true } };
if (
  dependsOnUnboundSigner(arrow, unbound) &&
  dependsOnUnboundSigner({ ...arrow, source: arrow.target, target: arrow.source }, unbound) &&
  !dependsOnUnboundSigner({ ...arrow, data: { money: true, hand: true } }, unbound) &&
  !dependsOnUnboundSigner({ ...arrow, data: {} }, unbound) &&
  !dependsOnUnboundSigner(arrow, new Set())
) ok("disconnect removes automatic signer arrows in either direction only");
else bad("disconnect arrow cleanup", wantId);
if (missing.length === 1 && missing[0]!.id === wantId) {
  ok("auto-edge trezor × LL");
} else {
  bad("auto-edge trezor × LL", JSON.stringify(missing));
}

if (edgeHandMoved({ money: true, hand: true })) ok("hand edge skipped");
else bad("hand edge", "edgeHandMoved false");

const llRows = [
  {
    counterparty: "0x2222222222222222222222222222222222222222",
    direction: "out" as const,
    symbol: "USDL",
  },
  {
    counterparty: "0x2222222222222222222222222222222222222222",
    direction: "out" as const,
    symbol: "WPLS",
  },
];
const llMove = latestMoneyMove(llRows, "0x2222222222222222222222222222222222222222", {
  preferSymbols: moneyArrowFetchHints("lend-liquidloans").preferSymbols,
});
if (llMove?.symbol === "WPLS") ok("LL prefer collateral symbol");
else bad("LL prefer collateral", llMove?.symbol ?? "null");

if (moneyArrowFetchHints("pulse-hex").forceSymbol === "HEX") ok("HEX forceSymbol");
else bad("HEX forceSymbol", "");

if (edgeFlowSymbol({ money: true, flow: " PLX " }) === "PLX") ok("edgeFlowSymbol trim");
else bad("edgeFlowSymbol", "");

const redirected = {
  id: "e-eth-bridge", source: "wallet-watch", target: CORRIDOR_BRIDGE_ID,
  sourceHandle: "out", targetHandle: "in", data: { hand: true },
};
const endpoints = new Set([redirected.source, redirected.target]);
const afterRemoval = mergeCorridorEdges([redirected], endpoints);
endpoints.add(CORRIDOR_ETH_ID);
const afterRestore = mergeCorridorEdges(afterRemoval, endpoints);
for (const result of [afterRemoval, afterRestore]) {
  const matches = result.filter(edge => edge.id === redirected.id);
  if (matches.length !== 1 || matches[0]?.source !== redirected.source ||
      matches[0]?.sourceHandle !== redirected.sourceHandle) {
    bad("redirected corridor arrow survives tidy", JSON.stringify(matches));
  }
}

if (fail > 0) process.exit(1);
console.log(`done · ${EARN_PROTOCOL_IDS.length} earn pins · 0 failures`);
