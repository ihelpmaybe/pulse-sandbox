#!/usr/bin/env node
/**
 * Recommended Pulse read path for the desk — wraps scripts/rpc-cache-proxy.mjs.
 */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const proxy = join(dirname(fileURLToPath(import.meta.url)), "..", "rpc-cache-proxy.mjs");
const child = spawn(process.execPath, [proxy, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: process.env,
});
child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});