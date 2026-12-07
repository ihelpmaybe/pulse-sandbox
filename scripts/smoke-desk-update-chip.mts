/**
 * DeskUpdateChip + registerSw — no chip until waiting; Reload posts SKIP_WAITING only.
 * See lab/UPDATES.md
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    console.error(`smoke-desk-update-chip: FAIL ${msg}`);
    process.exit(1);
  }
}

function main(): void {
  const chip = readFileSync(join(root, "src/ui/DeskUpdateChip.tsx"), "utf8");
  assert(/if \(!ready\) return null/.test(chip), "chip hidden until ready");

  const sw = readFileSync(join(root, "public/sw.js"), "utf8");
  const installSlice = sw
    .slice(
      sw.indexOf('addEventListener("install"'),
      sw.indexOf('addEventListener("message"'),
    )
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "");
  assert(!/skipWaiting\s*\(/.test(installSlice), "no skipWaiting on install");
  assert(/SKIP_WAITING/.test(sw), "sw listens for SKIP_WAITING");

  const reg = readFileSync(join(root, "src/registerSw.ts"), "utf8");
  assert(
    /postMessage\(\{\s*type:\s*["']SKIP_WAITING["']\s*\}\)/.test(reg),
    "applyWaitingUpdate posts SKIP_WAITING",
  );
}

void (async () => {
  main();

  const posted: unknown[] = [];
  const worker = {
    state: "installed",
    postMessage(data: unknown) {
      posted.push(data);
    },
    addEventListener() {},
    removeEventListener() {},
  } as unknown as ServiceWorker;

  Object.defineProperty(globalThis, "window", {
    value: { dispatchEvent: () => true },
    configurable: true,
  });
  Object.defineProperty(globalThis, "navigator", {
    value: {
      serviceWorker: {
        controller: null,
        addEventListener(_type: string, _fn: () => void) {},
        removeEventListener(_type: string, _fn: () => void) {},
      },
    },
    configurable: true,
  });

  const { bindWaitingWorkerForSmoke, applyWaitingUpdate } = await import(
    "../src/registerSw.ts"
  );

  bindWaitingWorkerForSmoke(worker);
  applyWaitingUpdate();

  assert(posted.length === 1, "exactly one postMessage on Reload");
  assert(
    typeof posted[0] === "object" &&
      posted[0] !== null &&
      (posted[0] as { type?: string }).type === "SKIP_WAITING",
    "message type is SKIP_WAITING only",
  );

  console.log("smoke-desk-update-chip: ok");
})();