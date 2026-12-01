/**
 * Desk spine smoke — degraded bag builder + risk hints + DefiLlama proxy shape.
 * Lab/local only. No broadcast.
 */
import { syncTxRiskHints } from "../src/lib/txRiskHints.ts";
import { PULSE_COINS } from "../src/modules/coins.ts";
import { hasDirectPair, buildPath, EUSDC } from "../src/chain/pulsexPath.ts";
import {
  anvilSimBroadcast,
  canAnvilSimBroadcast,
} from "../src/lab/anvilSimBroadcast.ts";
import { ANVIL_ACCOUNT_0 } from "../src/lab/anvilKeys.ts";
import { rpcProxyAllowed } from "../src/lib/rpcUrlPolicy.ts";
import { ANVIL_RPC_URL } from "../src/modules/rpc-endpoints.ts";

let fail = 0;

function ok(label: string): void {
  console.log(`ok · ${label}`);
}
function bad(label: string, detail: string): void {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

async function main(): Promise<void> {
  const hex = PULSE_COINS.find((c) => c.id === "hex")!;
  const usdc = PULSE_COINS.find((c) => c.id === "usdc-bridged")!;
  const path = buildPath(usdc, hex);
  if (
    path.length === 2 &&
    path[0]!.toLowerCase() === EUSDC.toLowerCase() &&
    hasDirectPair(usdc.address as `0x${string}`, hex.address as `0x${string}`)
  ) {
    ok("eUSDC/HEX direct path");
  } else bad("eUSDC/HEX direct path", `hops=${path.length}`);

  const hints = syncTxRiskHints({
    tokenAddress: "0xdeaddeaddeaddeaddeaddeaddeaddeaddeaddead",
    recipient: "not-an-address",
    amountHuman: "0",
  });
  if (hints.some((h) => h.tone === "warn" && /zero/i.test(h.text))) {
    ok("risk · zero amount");
  } else bad("risk · zero amount", JSON.stringify(hints));
  if (hints.some((h) => /catalog/i.test(h.text))) ok("risk · unknown token");
  else bad("risk · unknown token", JSON.stringify(hints));
  if (hints.some((h) => /0x address/i.test(h.text))) ok("risk · bad recipient");
  else bad("risk · bad recipient", JSON.stringify(hints));

  const known = syncTxRiskHints({
    tokenAddress: hex.address,
    recipient: ANVIL_ACCOUNT_0,
    amountHuman: "1",
  });
  if (known.some((h) => h.tone === "ok" && /HEX/i.test(h.text))) {
    ok("risk · known HEX");
  } else bad("risk · known HEX", JSON.stringify(known));

  if (canAnvilSimBroadcast(ANVIL_RPC_URL, ANVIL_ACCOUNT_0)) {
    ok("anvil gate allows #0");
  } else bad("anvil gate allows #0", "false");
  if (
    !canAnvilSimBroadcast(
      "https://pulsechain-rpc.publicnode.com",
      ANVIL_ACCOUNT_0,
    )
  ) {
    ok("anvil gate blocks public RPC");
  } else bad("anvil gate blocks public RPC", "true");

  const blockedMeta = rpcProxyAllowed("http://169.254.169.254/", []);
  if (!blockedMeta.ok && "error" in blockedMeta && blockedMeta.error === "blocked host") {
    ok("rpcProxyAllowed blocks metadata");
  } else bad("rpcProxyAllowed blocks metadata", JSON.stringify(blockedMeta));
  /* Manual curl: POST /rpc-proxy?url=http://169.254.169.254/ → 403 {"error":"blocked host"} */

  const sim = await anvilSimBroadcast({
    rpcUrl: "https://pulsechain-rpc.publicnode.com",
    from: ANVIL_ACCOUNT_0,
    tx: { to: ANVIL_ACCOUNT_0, data: "0x", value: 0n },
  });
  if (
    !sim.ok &&
    "error" in sim &&
    /Practice wallet|local Anvil/i.test(sim.error)
  ) {
    ok("anvil sim reject copy");
  } else bad("anvil sim reject copy", JSON.stringify(sim));

  if (fail > 0) {
    console.error(`spine smoke: ${fail} fail`);
    process.exitCode = 1;
    return;
  }
  console.log("spine smoke: ok");
}

void main();
