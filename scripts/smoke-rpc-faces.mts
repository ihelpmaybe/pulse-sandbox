/**
 * RPC face / failover smoke — no network.
 * Lite hosted stays off Network merge; failover never jumps public → lite/local.
 */
import {
  CACHE_PROXY_RPC_URL,
  DEFAULT_RPC_URL,
  LITE_RPC_HOSTED,
  LOCAL_RPC_URL,
  networkHttpRpcs,
  rpcFailoverCandidates,
  isCacheProxyRpc,
  isLiteHostedRpc,
  isLocalRpc,
} from "../src/modules/rpc-endpoints.ts";

let fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) console.log("ok", msg);
  else {
    fail += 1;
    console.error("FAIL", msg);
  }
}

const net = networkHttpRpcs();
ok(
  net.every((e) => e.face !== "lite"),
  "networkHttpRpcs has no face:lite",
);
ok(
  !net.some((e) => isLiteHostedRpc(e.url)),
  "networkHttpRpcs excludes Project Pi lite",
);
ok(
  net.some((e) => isLocalRpc(e.url)),
  "networkHttpRpcs still includes Anvil lab",
);

const fromPublic = rpcFailoverCandidates("https://pulsechain-rpc.publicnode.com");
ok(
  !fromPublic.some(
    (u) => isLiteHostedRpc(u) || isLocalRpc(u) || isCacheProxyRpc(u),
  ),
  "public failover skips lite + local + cache proxy",
);
ok(fromPublic.length > 0, "public failover has candidates");

/** G1 — desk default is public; mini/lite off must not appear in rotation. */
const fromDefault = rpcFailoverCandidates(DEFAULT_RPC_URL);
ok(
  !fromDefault.some(
    (u) => isLiteHostedRpc(u) || isLocalRpc(u) || isCacheProxyRpc(u),
  ),
  "default public failover skips lite/local/cache (mini off)",
);
ok(
  !isLocalRpc(DEFAULT_RPC_URL) && !isLiteHostedRpc(DEFAULT_RPC_URL),
  "DEFAULT_RPC_URL stays public when mini off",
);

const fromLocal = rpcFailoverCandidates(LOCAL_RPC_URL);
ok(
  fromLocal.includes(LITE_RPC_HOSTED) || fromLocal.length > 0,
  "local active may rotate into allowlist (incl. lite)",
);

if (fail) {
  console.error(`smoke-rpc-faces: ${fail} fail(s)`);
  process.exit(1);
}
console.log("smoke-rpc-faces: pass");
