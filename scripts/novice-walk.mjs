/**
 * Novice confusion walk — feeds docs/usability bot (not eng fixer).
 * npm run walk:novice
 */
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const queuePath = join(root, "lab/walks/novice-queue.json");
const mdPath = join(root, "lab/walks/NOVICE-QUEUE.md");

function read(rel) {
  const p = join(root, rel);
  return existsSync(p) ? readFileSync(p, "utf8") : "";
}

function loadQueue() {
  if (!existsSync(queuePath)) return { updated: null, items: [] };
  try {
    return JSON.parse(readFileSync(queuePath, "utf8"));
  } catch {
    return { updated: null, items: [] };
  }
}

/** @type {{ id: string, sev: string, kind: string, title: string, confuse: string, ask: string }[]} */
const findings = [];

function confuse(id, sev, kind, title, confuseWhy, ask) {
  findings.push({ id, sev, kind, title, confuse: confuseWhy, ask });
}

/* --- Standing “stupid questions” from happy-path chrome --- */
confuse(
  "what-is-seed-starter",
  "U0",
  "jargon",
  "What does Seed starter do?",
  "Button name sounds like crypto seed phrase — scary / wrong guess",
  "Plain label or one-line: “Put the starter boards on the desk”",
);

confuse(
  "three-wallets-which",
  "U0",
  "stuck",
  "Browser wallet vs Lab HD vs Trezor — which one is mine?",
  "Signer bar has three paths; phone is for Coinbase buy + scan desk QR to Trezor — desk is not a phone app",
  "First-run: MetaMask→Connect wallet · Trezor→Wallet module + Receive QR · Lab HD=practice only · Phone buys on CEX, scans desk QR",
);

confuse(
  "build-swap-dead-no-address",
  "U0",
  "stuck",
  "Build swap preview is greyed out and I don’t know why",
  "Needs an address; Lab HD / Anvil jargon doesn’t say “connect wallet first”",
  "Empty-state: “Connect Browser wallet (or practice Lab HD) before preview”",
);

confuse(
  "what-is-clear-sign",
  "U1",
  "jargon",
  "What is clear-sign / Clear-sign preview?",
  "Sounds like legalese; user doesn’t know it’s the “read before you pay” screen",
  "Rename face to “Review before send” + one sentence under it",
);

confuse(
  "what-is-anvil-lab",
  "U1",
  "jargon",
  "What is Anvil / Lab HD / sim broadcast?",
  "Looks like real money words next to practice mode",
  "Tutorial card: practice money on a fake local chain — never your seed",
);

confuse(
  "cex-walk-vs-seed",
  "U1",
  "stuck",
  "CEX walk vs Seed starter — which do I hit first?",
  "Two big stamp buttons; no “start here if you buy on Coinbase”",
  "One “Start here” chooser: I buy on an exchange → CEX walk · I’m already on Pulse → Seed",
);

confuse(
  "suggest-opt-opaque",
  "U1",
  "copy",
  "Suggest opt doesn’t sound like “find my buy path”",
  "Strip button name is insider",
  "Label like “Find cheaper path” or “Map my buy”",
);

confuse(
  "fee-map-scary",
  "U1",
  "jargon",
  "Fee Map / stamp / agg — I just want the fee in dollars",
  "Literacy assumed (stamp, agg, hop)",
  "One plain line: “About $X left after fees” before jargon",
);

confuse(
  "shelf-door-vs-live",
  "U2",
  "missing-tutorial",
  "Shelf says door vs live — what does that mean?",
  "Status literacy without opening cards",
  "Tooltip: door = opens a website · live = quotes inside this desk",
);

confuse(
  "hw-peer-vs-sign",
  "U1",
  "fear",
  "I added Ledger on the shelf but still can’t sign",
  "HW peer cards are deep-links; signing is Browser wallet / Trezor Connect",
  "Card face: “Opens companion — signing is Browser wallet or Trezor module”",
);

confuse(
  "risk-strip-not-audit",
  "U2",
  "copy",
  "Heuristic · not an audit — so is this safe or not?",
  "User wants yes/no; we give a disclaimer",
  "Tutorial: “Yellow means look twice — not a security guarantee”",
);

confuse(
  "bag-ours-3131",
  "U1",
  "stuck",
  "My bag / Ours / :3131 — do I need another app?",
  "Degraded bag vs portfolio server is invisible",
  "Plain: “Bag works with desk RPC; full scan needs Ours running (optional)”",
);

confuse(
  "hex-stakes-truncated-where",
  "U1",
  "stuck",
  "Watch shows HEX stakes + “more on-chain” — where do I stake / end?",
  "WalletWatch is a peek; stakeStart/end lives on the HEX card",
  "Use “Open HEX desk” on the watch strip (or shelf pulse-hex)",
);

confuse(
  "hex-stake-fee-map",
  "U2",
  "copy",
  "HEX stake clear-sign mentions Fee Map — am I paying a swap fee?",
  "Corridor language next to protocol stake looks like a DEX toll",
  "Plain: “HEX stake is gas only — Fee Map is optional corridor wiring”",
);

/* --- Earn shelf UX (Liquid Loans · Phiat · Powercity · PHUX · PHAME) --- */
confuse(
  "ll-nicr-jargon",
  "U1",
  "jargon",
  "Liquid Loans shows NICR and liq ~ USDL/PLS — is that my health score?",
  "Vault preview assumes Liquity literacy (NICR, MCR) with no plain ‘how safe am I’",
  "Face gloss: NICR = collateral vs debt ratio · yellow/red band or ‘safe / getting close’ before the number",
);

confuse(
  "phiat-oracle-incident",
  "U1",
  "fear",
  "Phiat says oracle-incident history — can I still lend here?",
  "Warning lives in fine print; beginner can’t tell ‘historic’ vs ‘broken right now’",
  "One line: what failed before · what the desk still shows when oracle read fails · link to incident note",
);

confuse(
  "powercity-earn-vs-flex",
  "U1",
  "stuck",
  "POWERCITY — EARN link vs FLEX link vs trove dropdown — which product am I in?",
  "Two products share one desk card; SP rows say earn/flex but trove op follows the dropdown only",
  "Chooser on face: ‘PLSX → PXDC (EARN)’ vs ‘pHEX → HEXDC (FLEX)’ · door links labeled same names",
);

confuse(
  "phux-swap-userdata-paste",
  "U1",
  "stuck",
  "PHUX swap wants userData pasted — what is that and where do I get it?",
  "Join is one-click; swap is honest paste-only — userData sounds like account settings",
  "Tutorial step: copy userData from phux.io swap preview or block scan · join doesn’t need it",
);

confuse(
  "phame-path-paste",
  "U1",
  "stuck",
  "PHAME wants path + prices pasted from phame.io — is that my wallet path?",
  "path[0] on the face looks like a folder path, not the collateral route the router needs",
  "Plain: ‘path = comma-separated token addresses from phame.io trade box’ · example on placeholder",
);

/* Swarm 13 — safety wiring (static source assertions) */
let swarm13Fail = 0;
function requireSource(re, rel, msg) {
  const t = read(rel);
  if (!re.test(t)) {
    console.error(`novice-walk: FAIL swarm-13 ${msg} (${rel})`);
    swarm13Fail += 1;
  }
}
requireSource(/LookalikeAckGate/, "src/WalletSendNode.tsx", "lookalike gate on wallet send");
requireSource(/dustSuspect[\s\S]*dust-tag|dust-tag[\s\S]*dustSuspect/, "src/ui/WalletWatchTxs.tsx", "dust tag on watch xfer rows");
requireSource(
  /showDust,\s*setShowDust\]\s*=\s*useState\(false\)/,
  "src/ui/PortfolioBagPanel.tsx",
  "bag hides dust by default",
);
const routeWalkSrc = read("src/modules/route-walk.ts");
requireSource(/STAMP_CEX_WALK_MODULE_IDS/, "src/modules/route-walk.ts", "stamp module ids on route-walk");
requireSource(/builtinRouteWalkSchemaError/, "src/modules/route-walk.ts", "walk schema v1 guard");
if (routeWalkSrc && !/moduleId:/.test(routeWalkSrc)) {
  console.error("novice-walk: FAIL swarm-13 builtin steps should name moduleId (route-walk.ts)");
  swarm13Fail += 1;
}

/* jargon hits in chrome files */
const JARGON = [
  ["eip-6963", /EIP-?6963/i, "U2", "EIP-6963 shows up in UI chrome"],
  ["rpc-essay", /\bRPC\b/, "U2", "RPC in user-facing strip without plain “network”"],
  ["calldata", /calldata/i, "U2", "calldata on a face a beginner clicks"],
];

const chromeFiles = [
  "src/desk/LabAddressBar.tsx",
  "src/desk/DeskStrip.tsx",
  "src/ui/DeskAppShell.tsx",
  "src/ui/ClearSignTxSummary.tsx",
];
for (const [id, re, sev, title] of JARGON) {
  for (const f of chromeFiles) {
    const t = read(f);
    if (re.test(t)) {
      confuse(
        `jargon-${id}-${f.replace(/[\\/]/g, "-")}`,
        sev,
        "jargon",
        title,
        `Found in ${f}`,
        "Replace or gloss in everyday words on the face",
      );
      break;
    }
  }
}

/* Merge */
const q = loadQueue();
const byId = new Map((q.items || []).map((i) => [i.id, i]));
const now = new Date().toISOString();
let added = 0;
for (const f of findings) {
  const prev = byId.get(f.id);
  if (prev) {
    if (prev.status === "done" || prev.status === "wontfix") continue;
    prev.seen = (prev.seen || 1) + 1;
    prev.lastSeen = now;
    continue;
  }
  byId.set(f.id, {
    id: f.id,
    sev: f.sev,
    kind: f.kind,
    title: f.title,
    confuse: f.confuse,
    ask: f.ask,
    status: "open",
    seen: 1,
    created: now,
    lastSeen: now,
  });
  added += 1;
}

const items = [...byId.values()].sort((a, b) => {
  const order = { U0: 0, U1: 1, U2: 2 };
  const d = (order[a.sev] ?? 9) - (order[b.sev] ?? 9);
  if (d !== 0) return d;
  return String(a.id).localeCompare(String(b.id));
});
const open = items.filter((i) => i.status === "open");
const body = {
  updated: now,
  tickNote: `novice-walk · +${added} new · ${open.length} open · ${items.length} total`,
  audience: "docs-usability-bot",
  items,
};
writeFileSync(queuePath, `${JSON.stringify(body, null, 2)}\n`, "utf8");

const lines = [
  `# Novice queue — docs & usability`,
  ``,
  `> Confused-user lane. Docs/usability bot drains this — not the eng fixer.`,
  ``,
  `**Last tick:** ${now}  `,
  `**Note:** ${body.tickNote}`,
  ``,
  `## Open`,
  ``,
];
for (const i of open) {
  lines.push(`### ${i.sev} · \`${i.id}\` · ${i.kind}`);
  lines.push(`- **${i.title}**`);
  lines.push(`- Confusion: ${i.confuse}`);
  lines.push(`- Docs ask: ${i.ask}`);
  lines.push(`- Seen: ${i.seen}`);
  lines.push(``);
}
writeFileSync(mdPath, lines.join("\n"), "utf8");

if (swarm13Fail) {
  console.error(`novice-walk: ${swarm13Fail} swarm-13 assertion(s) failed`);
  process.exit(1);
}

console.log(body.tickNote);
for (const i of open.slice(0, 15)) {
  console.log(`  ${i.sev} ${i.id} · ${i.title}`);
}
if (open.length > 15) console.log(`  … +${open.length - 15} more`);
