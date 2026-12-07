/**
 * Worker contract + optional live health fetch.
 * Run: node scripts/smoke-worker-health.mjs
 */
import { once } from "node:events";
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
  const launch = [
    "from http.server import HTTPServer",
    "from pulse_worker.serve_health import Handler",
    "server = HTTPServer(('127.0.0.1', 0), Handler)",
    "print(server.server_port, flush=True)",
    "server.serve_forever()",
  ].join("\n");
  const child = spawn(process.env.PYTHON || "python", ["-B", "-c", launch], {
    cwd: path.join(root, "worker"), stdio: ["ignore", "pipe", "inherit"], windowsHide: true,
  });
  try {
    await once(child, "spawn");
    let port = "";
    for await (const chunk of child.stdout) {
      port += chunk.toString();
      if (port.includes("\n")) break;
    }
    if (!/^\d+$/.test(port.trim())) throw new Error("Worker did not report a port");
    const base = "http://127.0.0.1:" + port.trim();
    const health = await fetchJson(base + "/health");
    assert(health.ok === true, "health ok");
    assert(typeof health.version === "string", "version");
    assert(health.contract === 1, "contract");
    const cmds = await fetchJson(base + "/commands");
    assert(Array.isArray(cmds.commands), "commands");
    const listed = await fetchJson(base + "/tables");
    assert(Array.isArray(listed.tables) && listed.tables.includes("shared-schemas"), "tables list");
    const table = await fetchJson(base + "/tables/shared-schemas");
    assert(table.id === "shared-schemas", "table id");
    assert(Array.isArray(table.rows) && table.rows.length > 0, "table rows");
    assert(table.provenance?.readKind === "offchain-research", "table provenance");
    assert(table.schemaId === "worker-table-v1", "table schemaId");
    assert(listed.tables.includes("bridge-dex-quotes"), "bridge-dex-quotes listed");
    const quotes = await fetchJson(base + "/tables/bridge-dex-quotes");
    assert(quotes.id === "bridge-dex-quotes", "bridge table id");
    assert(Array.isArray(quotes.rows) && quotes.rows.length > 0, "bridge rows");
    const healthProviders = health.providers;
    assert(
      Array.isArray(healthProviders) && healthProviders.length > 0,
      "openbb provider advertised",
    );
  } finally {
    child.kill();
  }
}

async function main() {
  assert(workerBaseAllowed("http://127.0.0.1:8766"), "localhost allowed");
  assert(workerBaseAllowed("http://localhost:8766"), "localhost hostname allowed");
  assert(!workerBaseAllowed("https://evil.example/health"), "public https blocked");
  assert(!workerBaseAllowed("http://192.168.1.10:8766"), "LAN http blocked for research client");

  try {
    await liveProbe();
  } catch (e) {
    if (e?.code !== "ENOENT" || process.env.PYTHON) throw e;
    console.warn(
      "smoke-worker-health: live probe skipped",
      e instanceof Error ? e.message : String(e),
    );
  }

  console.log("smoke-worker-health: ok");
}

main();