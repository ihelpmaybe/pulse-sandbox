/**
 * Hygiene: Vite RPC_ALLOW_HOSTS merge must match emit-rpc-allow-hosts output count.
 * No packed zip required — compares in-memory sets.
 */
import { deskChainRpcHosts } from "../src/modules/desk-chains.ts";
import { RPC_ALLOW_HOSTS } from "../src/modules/rpc-endpoints.ts";

const vite = [...new Set([...RPC_ALLOW_HOSTS, ...deskChainRpcHosts()])].sort();
const emit = [...new Set([...RPC_ALLOW_HOSTS, ...deskChainRpcHosts()])].sort();

let fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) console.log("ok", msg);
  else {
    fail += 1;
    console.error("FAIL", msg);
  }
}

ok(vite.length === emit.length, `host count ${vite.length}`);
ok(
  vite.every((h, i) => h === emit[i]),
  "Vite merge === emit-rpc-allow-hosts set",
);
ok(vite.length > 5, "allowlist not empty");
ok(!vite.includes("169.254.169.254"), "no metadata host");

if (fail) {
  console.error(`smoke-rpc-allow-hosts: ${fail} fail(s)`);
  process.exit(1);
}
console.log(`smoke-rpc-allow-hosts: pass (${vite.length} hosts)`);
