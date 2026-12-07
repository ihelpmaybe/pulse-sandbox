/**
 * rpcUrlPolicy smoke — no network.
 */
import {
  customRpcPasteAllowed,
  isLanOrLocal,
  miniRpcLoopbackPortAllowed,
  rpcProxyAllowed,
} from "../src/lib/rpcUrlPolicy.ts";

const catalog = ["pulsechain-rpc.publicnode.com", "rpc.pulsechain.com"];

let fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) console.log("ok", msg);
  else {
    fail += 1;
    console.error("FAIL", msg);
  }
}

ok(isLanOrLocal("127.0.0.1"), "127 is local");
ok(isLanOrLocal("localhost"), "localhost is local");
ok(isLanOrLocal("192.168.1.10"), "192.168 LAN");
ok(isLanOrLocal("10.0.0.2"), "10.x LAN");
ok(isLanOrLocal("172.16.0.1"), "172.16 LAN");
ok(!isLanOrLocal("8.8.8.8"), "public IP not LAN");

ok(
  rpcProxyAllowed("https://pulsechain-rpc.publicnode.com", catalog).ok,
  "catalog https ok",
);
ok(
  rpcProxyAllowed("http://127.0.0.1:8545", catalog).ok,
  "local http ok",
);
ok(
  rpcProxyAllowed("http://127.0.0.1:8546", catalog).ok,
  "alt mini RPC port ok",
);
ok(miniRpcLoopbackPortAllowed("127.0.0.1", "8545"), "mini port 8545");
ok(!miniRpcLoopbackPortAllowed("127.0.0.1", "9999"), "random loopback port blocked");
const badLoopback = rpcProxyAllowed("http://127.0.0.1:9999", catalog);
ok(!badLoopback.ok && "error" in badLoopback, "loopback RPC off allowlist rejected");
ok(
  rpcProxyAllowed("http://192.168.0.5:8545", catalog).ok,
  "LAN http ok",
);

const meta = rpcProxyAllowed("http://169.254.169.254/", catalog);
ok(!meta.ok && "error" in meta && meta.error === "blocked host", "metadata blocked");

const cred = rpcProxyAllowed("https://user:pass@rpc.pulsechain.com", catalog);
ok(
  !cred.ok && "error" in cred && cred.error.includes("password"),
  "credentials blocked",
);

const plainHttp = rpcProxyAllowed("http://evil.example.com", catalog);
ok(
  !plainHttp.ok &&
    "error" in plainHttp &&
    plainHttp.error.includes("https"),
  "public http must be https",
);

const customHttps = rpcProxyAllowed("https://custom.example.com/rpc", catalog);
ok(customHttps.ok, "custom https outside catalog ok");

const customPasteHttp = customRpcPasteAllowed("http://evil.example.com/rpc");
ok(
  !customPasteHttp.ok &&
    "error" in customPasteHttp &&
    customPasteHttp.error.includes("https"),
  "custom paste public http must be https",
);
ok(customRpcPasteAllowed("https://custom.example.com/rpc").ok, "custom paste https ok");

if (fail) {
  console.error(`rpc-url-policy.test: ${fail} fail(s)`);
  process.exit(1);
}
console.log("rpc-url-policy.test: pass");
