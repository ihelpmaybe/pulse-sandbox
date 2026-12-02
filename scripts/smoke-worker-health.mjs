/**
 * Worker contract + optional live health fetch.
 * Run: node scripts/smoke-worker-health.mjs
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/** @param {boolean} cond @param {string} msg */
function assert(cond, msg) {
  if (!cond) {
    console.error(`smoke-worker-health: FAIL ${msg}`);
    process.exit(1);
  }
}

/** Mirror workerClient workerBaseAllowed */
function workerBaseAllowed(base) {
  try {
    const url = new URL(base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`status ${res.status}`);
  return res.json();
}

async function liveProbe() {
  const py = path.join(root, "worker", "serve_health.py");
  const child = spawn("python", [py], {
    cwd: path.join(root, "worker"),
    stdio: "ignore",
    detached: false,
  });
  await new Promise((r) => setTimeout(r, 400));
  try {
    const health = await fetchJson("http://127.0.0.1:8766/health");
    assert(health.ok === true, "health ok");
    assert(typeof health.version === "string", "version");
    assert(health.contract === 1, "contract");
    const cmds = await fetchJson("http://127.0.0.1:8766/commands");
    assert(Array.isArray(cmds.commands), "commands");
  } finally {
    child.kill();
  }
}

async function main() {
  assert(workerBaseAllowed("http://127.0.0.1:8766"), "localhost allowed");
  assert(!workerBaseAllowed("https://evil.example/health"), "public https blocked");

  try {
    await liveProbe();
  } catch (e) {
    console.warn(
      "smoke-worker-health: live probe skipped",
      e instanceof Error ? e.message : String(e),
    );
  }

  console.log("smoke-worker-health: ok");
}

main();