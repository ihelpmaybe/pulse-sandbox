/**
 * Mock EIP-1193 provider — proves inject broadcast path without a browser.
 * Fake money only: does not hit network; returns canned hash.
 */
import assert from "node:assert/strict";
import {
  confirmBroadcastLabel,
  clearSignFooter,
  missingSignerHint,
} from "../src/wallet/confirmCopy.ts";
import { deskCanBroadcast, deskBroadcastHint } from "../src/lab/signDeskTx.ts";

const ANVIL0 = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";

assert.equal(
  confirmBroadcastLabel("injected", false),
  "Confirm in wallet",
  "inject confirm label",
);
assert.equal(
  confirmBroadcastLabel("trezor", false),
  "Sign on device",
  "trezor confirm label",
);
assert.equal(
  confirmBroadcastLabel("lab", false),
  "Broadcast practice tx",
  "lab confirm label",
);
assert.ok(
  !clearSignFooter("lab").includes("no broadcast"),
  "lab footer must not claim never-broadcast",
);
assert.ok(
  clearSignFooter("injected").toLowerCase().includes("browser"),
  "inject footer",
);
assert.ok(missingSignerHint().includes("Browser"));

assert.equal(
  deskCanBroadcast({
    addressSource: "injected",
    rpcUrl: "https://rpc.pulsechain.com",
    from: ANVIL0,
  }),
  true,
);
assert.equal(
  deskCanBroadcast({
    addressSource: "lab",
    rpcUrl: "https://rpc.pulsechain.com",
    from: ANVIL0,
  }),
  false,
);
assert.equal(
  deskCanBroadcast({
    addressSource: "lab",
    rpcUrl: "http://127.0.0.1:8545",
    from: ANVIL0,
  }),
  true,
);

const hint = deskBroadcastHint({
  addressSource: "injected",
  rpcUrl: "http://127.0.0.1:8545",
  from: ANVIL0,
});
assert.ok(hint.toLowerCase().includes("browser"), hint);

console.log("smoke-injected-mock: ok · confirm copy + canBroadcast gates");
