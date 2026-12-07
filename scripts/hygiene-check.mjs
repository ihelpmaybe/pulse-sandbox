/**
 * Repo hygiene — personal sludge, oversized files, naked suppressions.
 * Complements ESLint; run via `npm run hygiene` or inside `npm run lint`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { runStripLastQuoteAsserts } from "./smoke-strip-last-quote.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const srcDir = path.join(root, "src");
const indexHtml = path.join(root, "index.html");

const queue = JSON.parse(fs.readFileSync(path.join(root, "lab/clone/queue.json"), "utf8"));
const cloneIds = new Set();
for (const ticket of queue.items) {
  if (typeof ticket.id !== "string" || !ticket.id.trim() || cloneIds.has(ticket.id)
    || !["P0", "P1", "P2", "P3"].includes(ticket.sev)
    || !["open", "done", "blocked", "wontfix"].includes(ticket.status)) {
    throw new Error(`Invalid clone queue ticket: ${JSON.stringify(ticket)}`);
  }
  cloneIds.add(ticket.id);
}

const SRC_MAX_LINES = 500;

/**
 * Theme segments under src/styles/*.css are already split (flow-nodes.css … .4).
 * Allowlist them from the >500 line warn (src/styles/cascade/ removed WAVE-400).
 */
function isStylesThemeAllowlisted(relPosix) {
  return /^src\/styles\/[^/]+\.css$/.test(relPosix);
}

/** Token / product names — not operator nicknames */
const PUMP_ALLOW = [
  /\bPulsePump\b/i,
  /\bPUMP\b/, // bare ticker in chain context
  /\bpump\.fun\b/i,
  /\bpump\.tires\b/i,
  /\bpump-tires\b/i,
  /\bPumpTires\b/i,
];

const PUMP_SLUDGE = /\bpump\b/i;

const NAKED_SUPPRESS = [
  /@ts-ignore(?!\s+—|\s+--|\s+\S{8,})/g,
  /eslint-disable(?:-next-line|-line)?(?!\s+—|\s+--|\s+\S{8,})\s*$/gm,
];

let warnCount = 0;
let errorCount = 0;

function warn(msg) {
  console.warn(`WARN: ${msg}`);
  warnCount += 1;
}

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  errorCount += 1;
}

function walk(dir) {
  const out = [];
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, name.name);
    if (name.isDirectory()) out.push(...walk(p));
    else if (/\.(ts|tsx|js|jsx|css)$/.test(name.name)) out.push(p);
  }
  return out;
}

function lineCount(file) {
  return fs.readFileSync(file, "utf8").split(/\r?\n/).length;
}

function checkPumpSludge(file, text) {
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!PUMP_SLUDGE.test(line)) continue;
    if (PUMP_ALLOW.some((re) => re.test(line))) continue;
    fail(`${path.relative(root, file)}:${i + 1} personal nickname “pump”`);
  }
}

function checkSuppressions(file, text) {
  for (const re of NAKED_SUPPRESS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      const before = text.slice(0, m.index);
      const line = before.split(/\r?\n/).length;
      fail(
        `${path.relative(root, file)}:${line} suppression without reason (need ≥8 chars after directive)`,
      );
    }
  }
}

/** WAVE 200 #10 — Lab HD never costumed as Trezor / soft-seed hardware. */
const LAB_TREZOR_COSTUME = /\bLab(?:\s+HD)?\b.{0,80}\bTrezor\b/i;
const CONFIRM_ON_TREZOR = /Confirm on Trezor/i;
const SOFT_SEED_TREZOR =
  /soft[-\s]?seed.{0,40}Trezor|Trezor.{0,40}soft[-\s]?seed/i;

function checkHardwareHonesty(file, text) {
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (LAB_TREZOR_COSTUME.test(line)) {
      fail(
        `${path.relative(root, file)}:${i + 1} Lab.*Trezor costume string (don’t-pretend)`,
      );
    }
    if (CONFIRM_ON_TREZOR.test(line)) {
      fail(
        `${path.relative(root, file)}:${i + 1} “Confirm on Trezor” — use device / Connect wording`,
      );
    }
    if (SOFT_SEED_TREZOR.test(line) && !/no soft[-\s]?seed/i.test(line)) {
      fail(
        `${path.relative(root, file)}:${i + 1} soft-seed + Trezor costume`,
      );
    }
  }
}

const MAINNET_NAG =
  /try it (?:live|on mainnet)|do a tiny swap|next:\s*you confirm on trezor/i;

function checkMainnetNag(file, text) {
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (MAINNET_NAG.test(lines[i])) {
      fail(`${path.relative(root, file)}:${i + 1} mainnet try-it nag string`);
    }
  }
}

for (const file of walk(srcDir)) {
  const text = fs.readFileSync(file, "utf8");
  const n = lineCount(file);
  const rel = path.relative(root, file).split(path.sep).join("/");
  if (n > SRC_MAX_LINES && !isStylesThemeAllowlisted(rel)) {
    warn(`${rel} is ${n} lines (>${SRC_MAX_LINES})`);
  }
  checkPumpSludge(file, text);
  checkSuppressions(file, text);
  if (/\.(ts|tsx)$/.test(file)) {
    checkHardwareHonesty(file, text);
    checkMainnetNag(file, text);
  }
}

const confirmCopy = path.join(srcDir, "wallet", "confirmCopy.ts");
if (fs.existsSync(confirmCopy)) {
  const cc = fs.readFileSync(confirmCopy, "utf8");
  if (
    !/broadcast only on (Anvil|local test chain)/i.test(cc) ||
    !/Confirm in browser wallet/i.test(cc)
  ) {
    fail("confirmCopy.ts missing practice/Anvil / inject footer truth");
  }
} else {
  fail("confirmCopy.ts missing — clear-sign footers must live here");
}

if (fs.existsSync(indexHtml)) {
  const html = fs.readFileSync(indexHtml, "utf8");
  checkPumpSludge(indexHtml, html);
}

if (warnCount) console.warn(`\n${warnCount} warning(s).`);
if (errorCount) {
  console.error(`\n${errorCount} error(s) — hygiene check failed.`);
  process.exit(1);
}

runStripLastQuoteAsserts();

const nodeTypesSmoke = spawnSync(
  process.execPath,
  [path.join(root, "scripts/smoke-module-node-types.mjs")],
  { cwd: root, stdio: "inherit", windowsHide: true },
);
if (nodeTypesSmoke.status !== 0) {
  process.exit(nodeTypesSmoke.status ?? 1);
}

const shelfDoorsSmoke = spawnSync(
  process.execPath,
  [
    path.join(root, "node_modules/tsx/dist/cli.mjs"),
    path.join(root, "scripts/smoke-shelf-product-doors.mts"),
  ],
  { cwd: root, stdio: "inherit", windowsHide: true },
);
if (shelfDoorsSmoke.status !== 0) {
  process.exit(shelfDoorsSmoke.status ?? 1);
}

console.log("hygiene-check: ok");
