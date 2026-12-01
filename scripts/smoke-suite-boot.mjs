/**
 * WAVE-300 #70 — Suite probe soft-fail must not throw (boot-safe).
 * Run without Vite; fetch to closed localhost ports is expected.
 */
import { pathToFileURL } from "node:url";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

async function loadProbes() {
  const modPath = join(ROOT, "src", "trezor", "trezorProbes.ts");
  return import(pathToFileURL(modPath).href);
}

async function main() {
  const { probeSuiteHttp, probeBridgeHttp, plainProbeFailNote } =
    await loadProbes();

  plainProbeFailNote("Bridge", 404, '{"error":"fetch failed"}');

  const suite = await probeSuiteHttp();
  const bridge = await probeBridgeHttp();

  const states = new Set(["checking", "up", "site", "down", "unknown"]);
  if (!states.has(suite.state) || !states.has(bridge.state)) {
    console.error("invalid probe state", suite.state, bridge.state);
    process.exitCode = 1;
    return;
  }

  const bridgeNote =
    bridge.state === "down" || bridge.state === "unknown"
      ? "bridge down ok (soft)"
      : `bridge ${bridge.state}`;
  console.log(
    `suite-boot smoke ok · suite=${suite.state} · ${bridgeNote} · notes ok`,
  );
}

main().catch((e) => {
  console.error("suite-boot smoke crashed", e);
  process.exitCode = 1;
});