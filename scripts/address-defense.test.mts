/**
 * addressDefense smoke — no network.
 */
import {
  findLookalike,
  normalizeAddr,
} from "../src/lib/addressDefense.ts";
import { isDustLikeInbound } from "../src/lib/blockscout.ts";

let fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) console.log("ok", msg);
  else {
    fail += 1;
    console.error("FAIL", msg);
  }
}

const trusted = "0x1111111111111111111111111111111111111111";
const poison = "0x1111222211111111111111111111111111111111";

ok(normalizeAddr(trusted) === trusted.toLowerCase(), "normalize checksum");
ok(normalizeAddr("bad") === null, "reject junk");

const hit = findLookalike(poison, [trusted]);
ok(hit != null && hit.trusted === trusted.toLowerCase(), "lookalike head+tail");
ok(findLookalike(trusted, [trusted]) === null, "same addr not lookalike");

ok(isDustLikeInbound("in", "0", 18), "zero inbound dust");
ok(!isDustLikeInbound("in", "10000000000000000", 18), "0.01 token not dust");
ok(!isDustLikeInbound("out", "1", 18), "outbound never dust");

console.log(fail === 0 ? "address-defense.test: pass" : `failures ${fail}`);
process.exit(fail === 0 ? 0 : 1);