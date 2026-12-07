/**
 * Desk Burn Bot B — bridge gate, export provenance, pending message store.
 */
import { omniEthToPulseDeskLine, omniWrongChainBlock } from "../src/chain/omniBridgeDeskGate.ts";
import { buildDeskExportEnvelope } from "../src/lib/deskExportEnvelope.ts";
import { createOmniPendingStore } from "../src/lib/omniPendingMessages.ts";

let fail = 0;
function ok(label: string) {
  console.log(`ok · ${label}`);
}
function bad(label: string, detail: string) {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

const BURN =
  "0x1111111111111111111111111111111111111111111111111111111111111111";

async function main() {
  const wrong = omniWrongChainBlock("eth-to-pulse", 369);
  if (wrong?.includes("369") && wrong.includes("Ethereum")) ok("eth→pulse wrong-chain block");
  else bad("eth→pulse wrong-chain block", String(wrong));

  const line = omniEthToPulseDeskLine("0.30%", 369);
  if (line.includes("Confirm blocked") && line.includes("Wrong chain")) ok("eth→pulse desk line");
  else bad("eth→pulse desk line", line);
  const armed = omniEthToPulseDeskLine("0.30%", 1);
  if (armed.includes("Fee before send")) ok("eth→pulse desk line armed");
  else bad("eth→pulse desk line armed", armed);

  const body = { version: 1, sample: true };
  const env = await buildDeskExportEnvelope(body, { sources: ["smoke-test"] });
  if (
    env.provenance.sha256.length === 64 &&
    env.provenance.chainId === 369 &&
    env.provenance.sources.includes("smoke-test")
  ) {
    ok("export envelope provenance");
  } else bad("export envelope provenance", JSON.stringify(env.provenance));

  const mem = new Map<string, string>();
  const store = createOmniPendingStore({
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
  });
  store.upsert({ burnTx: BURN, phase: "waiting-sigs", message: "0xabc" });
  const rows = store.list();
  if (rows.length === 1 && rows[0]?.phase === "waiting-sigs") ok("pending message store");
  else bad("pending message store", JSON.stringify(rows));

  store.remove(BURN);
  if (store.list().length === 0) ok("pending message remove");
  else bad("pending message remove", "still rows");

  if (fail) process.exit(1);
  console.log(`smoke-burn-b-bridge-export · ${fail} failures`);
}

void main();