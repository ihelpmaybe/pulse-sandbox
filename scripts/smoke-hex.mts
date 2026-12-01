/**
 * HEX desk smoke — live RPC globals + stake summary + clear-sign encode.
 * Read-only; does not broadcast.
 */
import { getAddress, type Address } from "viem";
import { fetchHexGlobalFace } from "../src/chain/hexGlobal.ts";
import { fetchHexStakeSummary } from "../src/chain/hexStakes.ts";
import {
  prepareStakeEnd,
  prepareStakeStart,
} from "../src/chain/hexStakeTx.ts";
import { DEFAULT_RPC_URL } from "../src/modules/rpc-endpoints.ts";

/** Sample staker for summary face only (checksummed). */
const SAMPLE = getAddress(
  "0x9a66a39a032084290ece7176cf1991256a749ff7",
) as Address;

let fail = 0;

function ok(label: string): void {
  console.log(`ok · ${label}`);
}
function bad(label: string, detail: string): void {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

const rpc = process.env.PULSE_RPC_URL?.trim() || DEFAULT_RPC_URL;

const g = await fetchHexGlobalFace(rpc);
if (!g.ok) bad("hex globals", g.error);
else ok(`hex globals · day ${g.currentDay}`);

const s = await fetchHexStakeSummary(rpc, SAMPLE);
if (!s.ok) bad("hex stakes", s.error);
else
  ok(
    `hex stakes · count ${s.stakeCount} · face ${s.shown}${
      s.truncated ? " truncated" : ""
    }`,
  );

try {
  const start = prepareStakeStart(1_000_000_000n, 365);
  if (!start.data?.startsWith("0x")) throw new Error("empty stakeStart data");
  ok(`encode stakeStart · ${start.label}`);
} catch (e) {
  bad("encode stakeStart", e instanceof Error ? e.message : String(e));
}

try {
  const end = prepareStakeEnd(0, 1, {
    formattedHex: "1000",
    mature: false,
  });
  if (!end.data?.startsWith("0x")) throw new Error("empty stakeEnd data");
  if (!/early end/i.test(end.label)) throw new Error("missing early-end copy");
  ok(`encode stakeEnd · ${end.label}`);
} catch (e) {
  bad("encode stakeEnd", e instanceof Error ? e.message : String(e));
}

if (fail > 0) {
  console.error(`smoke-hex · ${fail} fail(s)`);
  process.exit(1);
}
console.log("smoke-hex · pass");
