/**
 * PulseX / Piteas / 9mm — Anvil sim broadcast label only when gate allows.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let fail = 0;

function ok(label: string): void {
  console.log(`ok · ${label}`);
}
function bad(label: string, detail: string): void {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

const CONFIRM = readFileSync(
  join(ROOT, "src/wallet/confirmCopy.ts"),
  "utf8",
);
const FACES = [
  "src/ui/PulseXTradeQuoteFace.tsx",
  "src/ui/PiteasQuoteActions.tsx",
  "src/ui/NineMmSwapFace.tsx",
];

if (!CONFIRM.includes("Broadcast on Anvil (sim)")) {
  bad("confirmCopy", "missing Anvil sim label");
} else {
  ok("confirmCopy · Anvil sim label");
}

for (const rel of FACES) {
  const text = readFileSync(join(ROOT, rel), "utf8");
  if (!text.includes("canAnvilSimBroadcast")) {
    bad(rel, "missing canAnvilSimBroadcast gate");
    continue;
  }
  if (!text.includes("anvilSim")) {
    bad(rel, "missing anvilSim passed to confirmBroadcastLabel");
    continue;
  }
  ok(`${rel} · gated label`);
}

if (fail) process.exit(1);
console.log("smoke-anvil-broadcast-label · pass");