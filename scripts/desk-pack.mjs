/**
 * Zip dist/ → release/pulse-sandbox-<ver>-web.zip + .sha256
 * Includes silent Open-Pulse-Sandbox.cmd/.vbs + serve-desk.ps1 (+ Debug/Stop).
 * Thin portable pack — not Electron.
 */
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// An isolated staging root lets a pack smoke use a copy of dist.
const packRoot = process.argv[2] ? resolve(process.argv[2]) : root;
const dist = join(packRoot, "dist");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const ver = pkg.version || "0.0.0";
const outDir = join(packRoot, "release");
const zipName = `pulse-sandbox-${ver}-web.zip`;
const zipPath = join(outDir, zipName);

if (!existsSync(join(dist, "index.html"))) {
  console.error("dist/index.html missing — run npm run build first");
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

writeFileSync(
  join(dist, "README-OPEN.txt"),
  [
    "Pulse Sandbox — portable desk",
    "",
    "ONLY THIS: double-click  Open-Pulse-Sandbox.cmd",
    "No black window. Browser opens the desk by itself.",
    "The Windows launcher serves the desk, RPC proxy, and Desk Reach probes.",
    "Python is optional and only needed for separate research worker features.",
    "Ignore every other file in this folder (they are the app guts).",
    "",
    "Want a Start-menu / desktop app icon? In Chrome/Edge use Install",
    "(Desk… → Install Pulse Sandbox) while the desk is open.",
    "",
    "When done: close the browser tab (Sandbox stops in a few seconds),",
    "or Desk… → Quit local server.",
    "",
    "Folder says in use? Double-click Stop-Pulse-Sandbox.cmd, then delete.",
    "",
    "Trouble? Use Open-Pulse-Sandbox-Debug.cmd (shows a console).",
    "",
  ].join("\r\n"),
);

const copies = [
  ["Open-Pulse-Sandbox.cmd", "Open-Pulse-Sandbox.cmd"],
  ["Open-Pulse-Sandbox.vbs", "Open-Pulse-Sandbox.vbs"],
  ["Open-Pulse-Sandbox-Debug.cmd", "Open-Pulse-Sandbox-Debug.cmd"],
  ["Stop-Pulse-Sandbox.cmd", "Stop-Pulse-Sandbox.cmd"],
  ["serve-desk.ps1", "serve-desk.ps1"],
  ["Test-DeskLocalRpc.ps1", "Test-DeskLocalRpc.ps1"],
  ["desk-reach-targets.json", "desk-reach-targets.json"],
];
for (const [srcName, destName] of copies) {
  const src = join(root, "scripts", srcName);
  copyFileSync(src, join(dist, destName));
}

/* Emit allowlist + desk-reach targets for portable serve-desk.ps1. */
const emit = spawnSync(
  process.execPath,
  [
    "--import", "tsx",
    join(root, "scripts", "emit-rpc-allow-hosts.mts"),
    join(dist, "rpc-allow-hosts.json"),
  ],
  { cwd: root, encoding: "utf8" },
);
if (emit.status !== 0) {
  console.warn(
    "desk-pack: emit-rpc-allow-hosts failed — serve-desk will use fallback hosts",
  );
  if (emit.stderr) console.warn(emit.stderr);
}
const emitReach = spawnSync(
  process.execPath,
  [
    "--import", "tsx",
    join(root, "scripts", "emit-desk-reach-targets.mts"),
    join(dist, "desk-reach-targets.json"),
  ],
  { cwd: root, encoding: "utf8" },
);
if (emitReach.status !== 0) {
  console.warn(
    "desk-pack: emit-desk-reach-targets failed — portable /desk-reach may stub",
  );
  if (emitReach.stderr) console.warn(emitReach.stderr);
}

const isWin = process.platform === "win32";
let ok = false;
if (isWin) {
  const ps = "Get-ChildItem -LiteralPath $env:DESK_PACK_DIST | Compress-Archive -DestinationPath $env:DESK_PACK_ZIP -Force -ErrorAction Stop";
  const r = spawnSync(
    "powershell",
    ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps],
    { stdio: "inherit", env: { ...process.env, DESK_PACK_DIST: dist, DESK_PACK_ZIP: zipPath } },
  );
  ok = r.status === 0;
} else {
  const r = spawnSync("zip", ["-r", zipPath, "."], {
    cwd: dist,
    stdio: "inherit",
  });
  ok = r.status === 0;
}

if (!ok || !existsSync(zipPath)) {
  console.error("zip failed");
  process.exit(1);
}

const buf = readFileSync(zipPath);
const sha = createHash("sha256").update(buf).digest("hex");
writeFileSync(`${zipPath}.sha256`, `${sha}  ${zipName}\n`);
console.log(`desk-pack: ${zipPath}`);
console.log(`sha256: ${sha}`);
