/**
 * agent-policy.json must match deskAgentPolicy + Python MCP allowlist.
 * Run: tsx scripts/smoke-agent-policy.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deskAgentPolicyDocument } from "../src/lib/deskAgentPolicy.ts";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function parsePythonAllowlist(source: string): string[] {
  const match = source.match(/ALLOWLISTED_MCP_TOOLS\s*=\s*frozenset\(\{([^}]+)\}/s);
  if (!match) throw new Error("ALLOWLISTED_MCP_TOOLS not found");
  return [...match[1].matchAll(/"([a-z_][a-z0-9_]*)"/g)].map((m) => m[1]);
}

const expected = deskAgentPolicyDocument();
const onDisk = JSON.parse(
  readFileSync(path.join(root, "public", "agent-policy.json"), "utf8"),
) as ReturnType<typeof deskAgentPolicyDocument>;

const pySource = readFileSync(
  path.join(root, "worker", "pulse_worker", "report_mcp.py"),
  "utf8",
);
const pyTools = parsePythonAllowlist(pySource).sort();

if (JSON.stringify(onDisk) !== JSON.stringify(expected)) {
  console.error("smoke-agent-policy: public/agent-policy.json drift from deskAgentPolicy.ts");
  process.exit(1);
}

const diskTools = [...onDisk.tools].sort();
if (JSON.stringify(diskTools) !== JSON.stringify(pyTools)) {
  console.error("smoke-agent-policy: tools mismatch vs report_mcp.py allowlist");
  console.error("  ts/json:", diskTools);
  console.error("  python:", pyTools);
  process.exit(1);
}

if (onDisk.signing !== "human-only" || onDisk.canBroadcast !== false) {
  console.error("smoke-agent-policy: signing policy must be human-only / no broadcast");
  process.exit(1);
}

console.log("smoke-agent-policy: ok");