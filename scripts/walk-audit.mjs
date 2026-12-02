/**
 * Static walk auditor — feeds fixer-queue.json for the fix bot.
 * npm run walk:audit
 */
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const queuePath = join(root, "lab/walks/fixer-queue.json");
const mdPath = join(root, "lab/walks/FIXER-QUEUE.md");

function read(rel) {
  const p = join(root, rel);
  return existsSync(p) ? readFileSync(p, "utf8") : "";
}

function loadQueue() {
  if (!existsSync(queuePath)) {
    return { updated: null, items: [] };
  }
  try {
    return JSON.parse(readFileSync(queuePath, "utf8"));
  } catch (err) {
    console.error(`fixer-queue.json did not parse — left it untouched (${err.message})`);
    process.exit(1);
  }
}

/** @type {{ id: string, sev: string, title: string, why: string, hint?: string }[]} */
const findings = [];

function find(id, sev, title, why, hint) {
  findings.push({ id, sev, title, why, hint });
}

// --- scans ---
const serve = read("scripts/serve-desk.ps1");
const viteProxy = read("vite-rpc-proxy.ts");

const viteRoutes = [...viteProxy.matchAll(/path === "(\/[^"]+)"/g)].map((m) => m[1]);
const criticalZip = [
  "/defillama-pulse-tvl",
  "/trezor-suite",
  "/trezor-bridge",
  "/portfolio-bag",
  "/portfolio-probe",
  "/kraken-ticker",
  "/liberty-quote",
  "/changenow-quote",
  "/rubic-quote",
  "/desk-reach",
  "/hyperlane-igp-quote",
  "/perch-probe",
  "/bridge-probe",
];
for (const route of criticalZip) {
  if (viteRoutes.includes(route) && !serve.includes(route)) {
    find(
      `zip-missing-${route.slice(1)}`,
      route === "/desk-reach" ||
        route.startsWith("/hyperlane") ||
        route === "/perch-probe" ||
        route === "/bridge-probe"
        ? "P1"
        : "P0",
      `Zip serve-desk missing ${route}`,
      "Vite has this route; portable pack will 404 / fall through to index.html",
      "Port handler from vite-rpc-proxy.ts into scripts/serve-desk.ps1",
    );
  }
}

if (read("src/chain/changenow.ts").includes("import.meta.env?.DEV")) {
  find(
    "changenow-dev-only-proxy",
    "P0",
    "ChangeNOW still DEV-only desk proxy",
    "Prod/zip may hit CORS",
    "Always /changenow-quote",
  );
}

const rpcNode = read("src/RpcNode.tsx");
if (
  rpcNode.includes("Promise.all") &&
  rpcNode.includes("pingHttpRpc") &&
  !rpcNode.includes("allowNow")
) {
  find(
    "rpcnode-mount-stampede",
    "P1",
    "RpcNode probes endpoints on mount without allowNow",
    "Stampede public RPCs when card remounts",
    "Keep RpcNode as Network re-export or gate probes with allowNow / mapLimit",
  );
}

const godWarn = 500;
const godWatch = [
  "src/ui/FeeMapPanel.tsx",
  "src/ui/WalletWatchPanel.tsx",
  "src/modules/registryShelf.ts",
  "src/ui/PulseXTradePanel.tsx",
];
for (const rel of godWatch) {
  const text = read(rel);
  if (!text) continue;
  const lines = text.split(/\r?\n/).length;
  if (lines >= godWarn - 20) {
    find(
      `godfile-${rel.replace(/[\\/]/g, "-")}`,
      "P2",
      `${rel} at ${lines} lines (warn band)`,
      "Approaching god-file hygiene threshold",
      "Extract one panel/section module before it crosses 500",
    );
  }
}

if (
  !existsSync(join(root, "src/chain/omnibridgeClaimFetch.ts")) ||
  !read("src/ui/useOmniClaimCorridor.ts").includes("fetching-sigs")
) {
  find(
    "omni-getSignatures-todo",
    "P1",
    "OmniBridge signatures still paste-only",
    "Home AMB Helper getSignatures not fetched — footgun for relay clear-sign",
    "Wire helper eth_call or honest blocked UI",
  );
}

if (
  !read("src/wallet/injectSession.ts").includes("pulse-desk-inject-rdns") &&
  !read("src/desk/LabAddressBar.tsx").includes("rememberInjectRdns")
) {
  find(
    "inject-preferred-lost-on-reload",
    "P1",
    "Preferred EIP-6963 provider lost on reload",
    "Persisted addressSource=injected without rebound provider → broadcast may hit wrong injector",
    "Persist rdns + rebind on load, or clear injected on boot until reconnect",
  );
}

if (read("src/wallet/eip6963.ts").includes("timeoutMs = 120")) {
  find(
    "eip6963-timeout-tight",
    "P2",
    "EIP-6963 discover timeout 120ms may miss slow wallets",
    "Some injectors announce late",
    "Raise to ~300–500ms or retry once",
  );
}

/* Phones: desk receive QR (Coinbase → Trezor), not WalletConnect-as-product.
   Flag only if receive QR face is missing. */
if (!read("src/ui/ReceiveQrFace.tsx").includes("ReceiveQrFace")) {
  find(
    "receive-qr-desk",
    "P1",
    "Desk receive QR missing for phone→CEX→Trezor",
    "Sandbox is desktop; phone buys on CEX and scans the screen",
    "Ship ReceiveQrFace on signer bar / Trezor Get address",
  );
}

function readSyncSafe(p) {
  try {
    return readFileSync(p, "utf8");
  } catch {
    return "";
  }
}

if (!existsSync(join(root, "lab/docker/speculos/apps/eth.elf"))) {
  find(
    "speculos-no-eth-elf",
    "P2",
    "Speculos compose has no eth.elf mounted",
    "Ledger lab profile cannot honestly smoke APDU",
    "Drop real Nano ETH app ELF or deep-link-only until then",
  );
}

/* evm-corridor — peer home honesty (not a third walker) */
const ethNode = read("src/EthNetworkNode.tsx");
const omniCs = read("src/ui/OmniBridgeClearSignPanel.tsx");
const netNode = read("src/NetworkNode.tsx");
const ethSwitchesWallet =
  ethNode.includes("ensureInjectedChain") || ethNode.includes("armDeskChain");
if (!ethSwitchesWallet) {
  find(
    "evm-eth-arm-missing-inject",
    "P1",
    "Ethereum Arm desk does not switch browser wallet",
    "Peer home requires wallet_switchEthereumChain when injected",
    "Wire ensureInjectedChain in EthNetworkNode armDesk",
  );
}
if (!omniCs.includes("deskOnEth") && !omniCs.includes("chainId === 1")) {
  find(
    "evm-omni-eth-arm-cue-missing",
    "P1",
    "Omni ETH→Pulse clear-sign missing desk-on-Ethereum cue",
    "Must not Confirm ETH→Pulse while desk still on Pulse",
    "Gate warn on desk chainId === 1",
  );
}
const pulseSwitchesWallet =
  netNode.includes("ensureInjectedChain") || netNode.includes("armDeskChain");
if (!netNode.includes("Back to PulseChain") || !pulseSwitchesWallet) {
  find(
    "evm-pulse-back-missing-inject",
    "P1",
    "Back to PulseChain missing or no inject switch",
    "Symmetric with Ethereum arm for EVM-native desk",
    "Primary Back button + ensureInjectedChain(369)",
  );
}
if (!read("lab/EVM-NATIVE.md").includes("peer home")) {
  find(
    "evm-native-doctrine-missing",
    "P2",
    "lab/EVM-NATIVE.md doctrine missing",
    "Forever loop needs written peer-home rule",
    "Restore EVM-NATIVE.md",
  );
}

/* HEX earn stack — desk walk checklist (files + corridor + watch open) */
const hexStack = [
  ["src/HexNode.tsx", "hex-node"],
  ["src/ui/HexStakePanel.tsx", "hex-stake-panel"],
  ["src/ui/WalletWatchHex.tsx", "wallet-watch-hex"],
  ["src/modules/hedron.ts", "hedron-module"],
  ["src/modules/icosa.ts", "icosa-module"],
  ["src/modules/maximus.ts", "maximus-module"],
  ["src/fees/corridorEdges.ts", "corridor-hex"],
];
for (const [rel, id] of hexStack) {
  if (!existsSync(join(root, rel))) {
    find(
      `hex-stack-missing-${id}`,
      "P1",
      `HEX stack missing ${rel}`,
      "Earn walk needs HEX → Hedron → Icosa → Maximus wired",
      "Restore module / panel file",
    );
  }
}
const corridorHex = read("src/fees/corridorEdges.ts");
if (
  !corridorHex.includes("CORRIDOR_HEX_ID") ||
  !corridorHex.includes("e-coins-hex") ||
  !corridorHex.includes("e-hex-feemap")
) {
  find(
    "hex-corridor-fee-edge",
    "P2",
    "HEX corridor fee edges incomplete",
    "Coins→HEX and/or HEX→Fee Map auto-wire missing",
    "Keep CORRIDOR_HEX_ID rules in corridorEdges.ts",
  );
}
const watchHex = read("src/ui/WalletWatchHex.tsx");
if (!watchHex.includes("Open HEX desk") || !watchHex.includes("makeHexNode")) {
  find(
    "wallet-watch-open-hex",
    "P2",
    "WalletWatchHex missing Open HEX desk promote",
    "Truncated stakes should jump to pulse-hex",
    "Wire makeHexNode / fitView from WalletWatchHex",
  );
}
const shelfEarn = read("src/modules/registryShelf.ts");
const hexShelfOrder = [
  shelfEarn.indexOf("HEX_MODULE"),
  shelfEarn.indexOf("HEDRON_MODULE"),
  shelfEarn.indexOf("ICOSA_MODULE"),
  shelfEarn.indexOf("MAXIMUS_MODULE"),
];
if (hexShelfOrder.some((i) => i < 0) || hexShelfOrder.some((v, i, a) => i > 0 && v < a[i - 1])) {
  find(
    "hex-shelf-order",
    "P2",
    "Earn shelf HEX cluster out of order",
    "Want HEX → Hedron → Icosa → Maximus adjacent",
    "Sort registryShelf earn group",
  );
}

/* Shelf earn stack — LiquidLoans / Phiat / Powercity / PHUX / PHAME (files + corridor + shelf) */
const earnStack = [
  ["src/LiquidLoansNode.tsx", "liquidloans-node"],
  ["src/ui/LiquidLoansPanel.tsx", "liquidloans-panel"],
  ["src/modules/liquidLoans.ts", "liquidloans-module"],
  ["src/PhiatNode.tsx", "phiat-node"],
  ["src/ui/PhiatPanel.tsx", "phiat-panel"],
  ["src/modules/phiat.ts", "phiat-module"],
  ["src/PowercityNode.tsx", "powercity-node"],
  ["src/ui/PowercityCdpPanel.tsx", "powercity-panel"],
  ["src/modules/powercity.ts", "powercity-module"],
  ["src/PhuxNode.tsx", "phux-node"],
  ["src/ui/PhuxVaultFold.tsx", "phux-fold"],
  ["src/modules/phux.ts", "phux-module"],
  ["src/PhameNode.tsx", "phame-node"],
  ["src/ui/PhamePerpFold.tsx", "phame-fold"],
  ["src/modules/phame.ts", "phame-module"],
];
for (const [rel, id] of earnStack) {
  if (!existsSync(join(root, rel))) {
    find(
      `earn-stack-missing-${id}`,
      "P1",
      `Earn stack missing ${rel}`,
      "Desk walk needs LL → Phiat → Powercity → PHUX → PHAME wired",
      "Restore module / node / panel file",
    );
  }
}
const corridorEarn = read("src/fees/corridorEdges.ts");
const earnCorridorConsts = [
  "CORRIDOR_LIQUIDLOANS_ID",
  "CORRIDOR_PHIAT_ID",
  "CORRIDOR_POWERCITY_ID",
  "CORRIDOR_PHUX_ID",
  "CORRIDOR_PHAME_ID",
];
const missingEarnConsts = earnCorridorConsts.filter((c) => !corridorEarn.includes(c));
if (missingEarnConsts.length) {
  find(
    "earn-corridor-ids",
    "P2",
    "Shelf earn corridor module ids incomplete",
    `Missing ${missingEarnConsts.join(", ")} in corridorEdges.ts`,
    "Export CORRIDOR_* from module ids + SHELF_EARN_CORRIDOR_MODULES",
  );
}
const earnSlugs = ["liquidloans", "phiat", "powercity", "phux", "phame"];
const earnCorridorGenOk =
  corridorEarn.includes("shelfEarnCorridorRules") &&
  corridorEarn.includes("...shelfEarnCorridorRules()") &&
  corridorEarn.includes("e-coins-${slug}") &&
  corridorEarn.includes("e-watch-${slug}") &&
  corridorEarn.includes("e-${slug}-feemap");
const missingEarnSlugs = earnSlugs.filter((slug) => !corridorEarn.includes(`slug: "${slug}"`));
if (!earnCorridorGenOk || missingEarnSlugs.length) {
  find(
    "earn-corridor-fee-edge",
    "P2",
    "Shelf earn corridor fee edges incomplete",
    missingEarnSlugs.length
      ? `SHELF_EARN_CORRIDOR_MODULES missing slugs: ${missingEarnSlugs.join(", ")}`
      : "shelfEarnCorridorRules not wired into CORRIDOR_EDGE_RULES",
    "Keep SHELF_EARN_CORRIDOR_MODULES slugs + shelfEarnCorridorRules spread",
  );
}
const registryEarn = read("src/modules/registryShelf.ts");
const earnShelfMakers = [
  ["makeLiquidLoansNode", "LIQUID_LOANS_MODULE"],
  ["makePhiatNode", "PHIAT_MODULE"],
  ["makePowercityNode", "POWERCITY_MODULE"],
  ["makePhuxNode", "PHUX_MODULE"],
  ["makePhameNode", "PHAME_MODULE"],
];
for (const [maker, modRef] of earnShelfMakers) {
  if (!registryEarn.includes(maker) || !registryEarn.includes(`${modRef}.id`)) {
    find(
      `earn-shelf-wire-${modRef.toLowerCase()}`,
      "P2",
      `registryShelf missing ${maker} for ${modRef}`,
      "Shelf promote must construct earn / perp desk nodes",
      `Wire ${maker} in registryShelf for ${modRef}.id`,
    );
  }
}
const earnLendShelfOrder = [
  registryEarn.indexOf("LIQUID_LOANS_MODULE.id"),
  registryEarn.indexOf("PHIAT_MODULE.id"),
  registryEarn.indexOf("POWERCITY_MODULE.id"),
];
if (
  earnLendShelfOrder.some((i) => i < 0) ||
  earnLendShelfOrder.some((v, i, a) => i > 0 && v < a[i - 1])
) {
  find(
    "earn-lend-shelf-order",
    "P2",
    "Earn shelf lend cluster out of order",
    "Want Liquid Loans → Phiat → POWERCITY adjacent in registryShelf",
    "Sort registryShelf earn/lend subgroup",
  );
}

// Lab≠costume leftovers
const srcRoot = join(root, "src");
function walkTs(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkTs(p, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}
for (const file of walkTs(srcRoot)) {
  const text = readFileSync(file, "utf8");
  if (/Wallet \(Connect\)/.test(text)) {
    find(
      `stale-wallet-connect-copy-${relative(root, file).replace(/[\\/]/g, "-")}`,
      "P1",
      `Stale "Wallet (Connect)" copy in ${relative(root, file)}`,
      "Lies to browser-wallet users",
      "Use signerSourceLabel / missingSignerHint",
    );
  }
}

// Merge into queue
const q = loadQueue();
const byId = new Map(q.items.map((i) => [i.id, i]));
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
    title: f.title,
    why: f.why,
    hint: f.hint || "",
    status: "open",
    seen: 1,
    created: now,
    lastSeen: now,
  });
  added += 1;
}

const items = [...byId.values()].sort((a, b) => {
  const order = { P0: 0, P1: 1, P2: 2 };
  const d = (order[a.sev] ?? 9) - (order[b.sev] ?? 9);
  if (d !== 0) return d;
  return String(a.id).localeCompare(String(b.id));
});

const open = items.filter((i) => i.status === "open");
const body = {
  updated: now,
  tickNote: `walk-audit · +${added} new · ${open.length} open · ${items.length} total`,
  items,
};
writeFileSync(queuePath, `${JSON.stringify(body, null, 2)}\n`, "utf8");

const lines = [
  `# Fixer queue — Pulse Sandbox`,
  ``,
  `> Auditor lane feeds this. Fixer bot pops **open** P0→P2, marks \`status: done\` in \`fixer-queue.json\`, re-runs check/smoke.`,
  ``,
  `**Last tick:** ${now}  `,
  `**Note:** ${body.tickNote}`,
  ``,
  `## Open`,
  ``,
];
for (const i of open) {
  lines.push(`### ${i.sev} · \`${i.id}\``);
  lines.push(`- **${i.title}**`);
  lines.push(`- Why: ${i.why}`);
  if (i.hint) lines.push(`- Hint: ${i.hint}`);
  lines.push(`- Seen: ${i.seen}`);
  lines.push(``);
}
const done = items.filter((i) => i.status === "done");
if (done.length) {
  lines.push(`## Done (recent)`);
  lines.push(``);
  for (const i of done.slice(0, 20)) {
    lines.push(`- [x] ${i.sev} ${i.title} (\`${i.id}\`)`);
  }
  lines.push(``);
}
writeFileSync(mdPath, lines.join("\n"), "utf8");

console.log(body.tickNote);
for (const i of open.slice(0, 12)) {
  console.log(`  ${i.sev} ${i.id} · ${i.title}`);
}
if (open.length > 12) console.log(`  … +${open.length - 12} more`);
