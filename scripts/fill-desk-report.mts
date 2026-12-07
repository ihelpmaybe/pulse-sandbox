#!/usr/bin/env node
/**
 * Agent path: fill an E2 template from a desk export pack, optionally write via write-desk-report.
 *
 *   npx tsx scripts/fill-desk-report.mts portfolio --pack ./snapshot.json
 *   npx tsx scripts/fill-desk-report.mts walk-audit --pack ./walk-pack.json --write report-filled.md
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  FILL_TEMPLATE_IDS,
  fillTemplateFromPack,
  type FillTemplateId,
} from "../src/desk/fillDeskReport.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

function usage(): never {
  console.error(
    `Usage: tsx scripts/fill-desk-report.mts <${FILL_TEMPLATE_IDS.join("|")}> --pack <file.json> [--write <name.md>]`,
  );
  process.exit(1);
}

const args = process.argv.slice(2);
const template = args[0] as FillTemplateId | undefined;
if (!template || !FILL_TEMPLATE_IDS.includes(template)) usage();

let packPath: string | undefined;
let outName: string | undefined;
for (let i = 1; i < args.length; i++) {
  if (args[i] === "--pack" && args[i + 1]) {
    packPath = args[++i];
  } else if (args[i] === "--write" && args[i + 1]) {
    outName = args[++i];
  }
}
if (!packPath) usage();

const bytes = await readFile(packPath);
const pack = JSON.parse(bytes.toString("utf8")) as unknown;
const packHash = "sha256:" + createHash("sha256").update(bytes).digest("hex");
const markdown = fillTemplateFromPack(template, pack, { packHash });

if (outName) {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(
      "node",
      ["scripts/write-desk-report.mjs", outName!],
      { cwd: root, stdio: ["pipe", "inherit", "inherit"] },
    );
    child.stdin.write(markdown, "utf8");
    child.stdin.end();
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`write-desk-report exit ${code}`)),
    );
  });
} else {
  process.stdout.write(markdown);
}