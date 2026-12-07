/**
 * G11 — pulse-report-mcp tool manifest cannot register broadcast helpers.
 * Run: node scripts/smoke-mcp-manifest.mjs
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const workerDir = path.join(root, "worker");
const py = process.env.PYTHON || "python";

const proc = spawnSync(
  py,
  ["-B", "-m", "unittest", "test_mcp_manifest.McpManifestTest", "-v"],
  { cwd: workerDir, encoding: "utf-8", windowsHide: true },
);

if (proc.stdout) process.stdout.write(proc.stdout);
if (proc.stderr) process.stderr.write(proc.stderr);
if (proc.status !== 0) {
  console.error("smoke-mcp-manifest: FAIL");
  process.exit(proc.status ?? 1);
}
console.log("smoke-mcp-manifest: ok");