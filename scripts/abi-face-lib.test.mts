/**
 * abiFace.parse smoke — no network.
 */
import { ethReadView, faceFromAbi, formatWriteFace } from "../src/chain/abiFace.ts";

let fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) console.log("ok", msg);
  else {
    fail += 1;
    console.error("FAIL", msg);
  }
}

const face = faceFromAbi(
  "0x0000000000000000000000000000000000000001",
  [
    {
      type: "function",
      name: "deposit",
      stateMutability: "payable",
      inputs: [],
    },
    {
      type: "function",
      name: "balanceOf",
      stateMutability: "view",
      inputs: [{ type: "address", name: "a" }],
    },
  ],
  "Test",
  true,
);

ok(face.writes.length === 1 && face.writes[0]!.name === "deposit", "writes");
ok(face.views.includes("balanceOf"), "views");
ok(formatWriteFace(face).includes("deposit"), "formatWriteFace");

const legacy = faceFromAbi(face.address, [
  { type: "function", name: "symbol", constant: true, inputs: [] },
  { type: "function", name: "deposit", constant: true, payable: true },
  { type: "function", name: "reset", constant: true, stateMutability: "nonpayable" },
], null, true);
ok(legacy.views.join() === "symbol", "only the legacy constant appears as a read");
ok(legacy.writes.find(item => item.name === "deposit")?.stateMutability === "payable", "legacy payable write");
for (const write of legacy.writes) {
  const result = await ethReadView("", legacy.address, legacy.abi, write.name);
  ok(!result.ok && result.error === "missing fn in abi", write.name + " rejected before RPC");
}

console.log(fail === 0 ? "abi-face-lib.test: pass" : `failures ${fail}`);
process.exit(fail === 0 ? 0 : 1);
