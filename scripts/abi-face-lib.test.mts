/**
 * abiFace.parse smoke — no network.
 */
import { faceFromAbi, formatWriteFace } from "../src/chain/abiFace.ts";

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

console.log(fail === 0 ? "abi-face-lib.test: pass" : `failures ${fail}`);
process.exit(fail === 0 ? 0 : 1);