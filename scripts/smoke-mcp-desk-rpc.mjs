/**
 * J4 — MCP chain reads use desk-selected RPC; agents cannot inject rpcUrl in tool args.
 * Run: node scripts/smoke-mcp-desk-rpc.mjs
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function assert(cond, msg) {
  if (!cond) {
    console.error(`smoke-mcp-desk-rpc: FAIL ${msg}`);
    process.exit(1);
  }
}

const contractRead = readFileSync(
  path.join(root, "scripts", "mcp-contract-read.mjs"),
  "utf8",
);
assert(
  contractRead.includes("desk-selected only"),
  "mcp-contract-read must reject agent-supplied rpcUrl",
);
assert(
  contractRead.includes("/__sandbox/mcp-rpc"),
  "mcp-contract-read must read desk RPC selection",
);
assert(
  contractRead.includes("/rpc-proxy?url="),
  "mcp-contract-read must proxy through desk rpc-proxy",
);

const viteProxy = readFileSync(path.join(root, "vite-rpc-proxy.ts"), "utf8");
assert(
  viteProxy.includes('path === "/__sandbox/mcp-rpc"'),
  "vite middleware must expose mcp-rpc selection endpoint",
);
assert(
  viteProxy.includes('req.headers["x-desk-selection"]'),
  "mcp-rpc POST must require x-desk-selection",
);
assert(
  viteProxy.includes("req.headers.origin"),
  "mcp-rpc POST must require desk Origin (human UI paste)",
);

const deskCtx = readFileSync(path.join(root, "src", "desk", "DeskContext.tsx"), "utf8");
assert(
  deskCtx.includes('fetch("/__sandbox/mcp-rpc"'),
  "DeskContext must publish pulseRpcUrl to mcp-rpc on loopback",
);

console.log("smoke-mcp-desk-rpc: ok");