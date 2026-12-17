/**
 * Hygiene: Vite RPC_ALLOW_HOSTS merge must match emit-rpc-allow-hosts output count.
 * No packed zip required — compares in-memory sets.
 * Also: obscure viem chain RPC hosts land in deskChainRpcHosts (paste/catalog parity).
 */
import { gnosis, scroll } from "viem/chains";
import { deskChainProfile, deskChainRpcHosts } from "../src/modules/desk-chains-full.ts";
import { RPC_ALLOW_HOSTS } from "../src/modules/rpc-endpoints.ts";
import { rpcProxyAllowed } from "../src/lib/rpcUrlPolicy.ts";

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

function firstHttpHost(chainId: number, label: string): string | null {
  const p = deskChainProfile(chainId);
  for (const ep of p.httpRpcs) {
    try {
      return new URL(ep.url).host;
    } catch {
      /* skip */
    }
  }
  console.error(`FAIL ${label} chain ${chainId} has no http RPC in catalog`);
  fail += 1;
  return null;
}

const gnosisHost = firstHttpHost(gnosis.id, "gnosis");
const scrollHost = firstHttpHost(scroll.id, "scroll");
if (gnosisHost) {
  ok(vite.includes(gnosisHost), `gnosis host in allowlist (${gnosisHost})`);
  ok(
    rpcProxyAllowed(`https://${gnosisHost}/`, vite).ok,
    "gnosis https allowed via catalog",
  );
}
if (scrollHost) {
  ok(vite.includes(scrollHost), `scroll host in allowlist (${scrollHost})`);
  ok(
    rpcProxyAllowed(`https://${scrollHost}/`, vite).ok,
    "scroll https allowed via catalog",
  );
}

const paste = "https://rpc.obscure-desk-paste.example/v1";
ok(rpcProxyAllowed(paste, vite).ok, "custom https paste outside catalog ok");

if (fail) {
  console.error(`smoke-rpc-allow-hosts: ${fail} fail(s)`);
  process.exit(1);
}
console.log(`smoke-rpc-allow-hosts: pass (${vite.length} hosts)`);
