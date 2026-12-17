/** Write dist/rpc-allow-hosts.json for portable serve-desk.ps1 */
import { writeFileSync } from "node:fs";
import { deskChainRpcHosts } from "../src/modules/desk-chains-full.ts";
import { RPC_ALLOW_HOSTS } from "../src/modules/rpc-endpoints.ts";

const out = process.argv[2];
if (!out) {
  console.error("usage: emit-rpc-allow-hosts.mts <out.json>");
  process.exit(1);
}

const hosts = [...new Set([...RPC_ALLOW_HOSTS, ...deskChainRpcHosts()])].sort();
writeFileSync(out, `${JSON.stringify(hosts, null, 2)}\n`, "utf8");
console.log(`wrote ${hosts.length} hosts → ${out}`);
