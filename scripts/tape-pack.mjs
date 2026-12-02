import { createHash } from "node:crypto";
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = fileURLToPath(new URL("../", import.meta.url));
const { version } = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
const release = path.join(root, "release");
mkdirSync(release, { recursive: true });
const staging = mkdtempSync(path.join(tmpdir(), "pulse-tape-pack-"));
const archive = path.join(release, `pulse-tape-${version}-web.zip`);
const pending = path.join(release, `pulse-tape-${process.pid}.zip`);
try {
  cpSync(path.join(root, "dist"), staging, { recursive: true });
  for (const file of ["serve-desk.ps1", "Open-Markets.cmd", "desk-reach-targets.json"]) {
    copyFileSync(path.join(root, "scripts", file), path.join(staging, file));
  }
  execFileSync(process.execPath, ["--import", "tsx", "scripts/emit-rpc-allow-hosts.mts", path.join(staging, "rpc-allow-hosts.json")], { cwd: root });
  writeFileSync(path.join(staging, "README-OPEN.txt"), "Extract the archive, then open Open-Markets.cmd on Windows. The local server opens tape.html and serves the Desk link from the same folder.\r\n");
  if (process.platform === "win32") execFileSync("tar.exe", ["-a", "-cf", pending, "."], { cwd: staging });
  else execFileSync("zip", ["-qr", pending, "."], { cwd: staging });
  renameSync(pending, archive);
  const digest = createHash("sha256").update(readFileSync(archive)).digest("hex");
  writeFileSync(archive + ".sha256", `${digest}  ${path.basename(archive)}\n`);
  console.log(archive);
} finally {
  rmSync(pending, { force: true });
  if (path.dirname(staging) === path.resolve(tmpdir()) && path.basename(staging).startsWith("pulse-tape-pack-")) {
    rmSync(staging, { recursive: true, force: true });
  }
}
