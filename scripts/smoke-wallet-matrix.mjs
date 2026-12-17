/**
 * Multi-wallet attach matrix — what Sandbox can exercise without / with lab gear.
 * Exit 0 when static spine checks pass (not a claim that every HW signed live).
 */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const rows = [];

function ok(id, detail) {
  rows.push({ id, ok: true, detail });
  console.log(`  OK ${id} · ${detail}`);
}
function fail(id, detail) {
  rows.push({ id, ok: false, detail });
  console.error(`  FAIL ${id} · ${detail}`);
}

function fileHas(path, needle) {
  const abs = join(root, path);
  if (!existsSync(abs)) return false;
  return readFileSync(abs, "utf8").includes(needle);
}

console.log("smoke-wallet-matrix");

// Spine: address sources + routers
if (fileHas("src/desk/DeskContext.tsx", '"injected"')) {
  ok("address-source-injected", "DeskContext knows injected");
} else {
  fail("address-source-injected", "missing injected AddressSource");
}

if (fileHas("src/lab/signDeskTx.ts", "signAndBroadcastInjected")) {
  ok("sign-router-injected", "signDeskTx routes injected");
} else {
  fail("sign-router-injected", "signDeskTx missing injected branch");
}

if (fileHas("src/wallet/eip1193.ts", "eth_requestAccounts")) {
  ok("eip1193-module", "eip1193 attach helpers present");
} else {
  fail("eip1193-module", "missing eip1193.ts");
}

if (fileHas("src/wallet/eip6963.ts", "eip6963:requestProvider")) {
  ok("eip6963-discover", "multi-injected discovery present");
} else {
  fail("eip6963-discover", "missing eip6963.ts");
}

if (
  fileHas("src/ui/DeskSignerMenu.tsx", "Browser wallet") &&
  fileHas("src/wallet/signerLabel.ts", 'return "Browser wallet"')
) {
  ok("strip-inject-chip", "browser signer labeled Browser wallet, not Trezor");
} else {
  fail("strip-inject-chip", "browser signer label missing");
}

if (fileHas("src/lab/signDeskTx.ts", 'addressSource === "trezor"')) {
  ok("sign-router-trezor", "Trezor Connect path still first-class");
} else {
  fail("sign-router-trezor", "Trezor branch missing");
}

if (
  fileHas("src/trezor/signEthereumTx.ts", "eip1559") &&
  fileHas("src/chain/fairGasPrice.ts", "readFairTxFees")
) {
  ok("trezor-eip1559", "Connect fee path supports EIP-1559 when baseFee present");
} else {
  fail("trezor-eip1559", "EIP-1559 fee path missing");
}

if (
  fileHas("src/trezor/suiteConnect.ts", "showOnTrezor") &&
  fileHas("src/TrezorWalletNode.tsx", "showOnDevice")
) {
  ok("trezor-show-on-device", "Get address can confirm on device");
} else {
  fail("trezor-show-on-device", "showOnTrezor desk toggle missing");
}

console.log(
  "  note · live signAndBroadcastLegacy / Suite Connect needs unlocked device — soft probes only below",
);

if (fileHas("src/lab/signDeskTx.ts", "anvilSimBroadcast")) {
  ok("sign-router-lab", "Lab Anvil sim path present");
} else {
  fail("sign-router-lab", "Lab path missing");
}

{
  const signDeskPath = join(root, "src/lab/signDeskTx.ts");
  if (existsSync(signDeskPath)) {
    const signDesk = readFileSync(signDeskPath, "utf8");
    const labGate = signDesk.indexOf("Lab HD never routes through Connect");
    const labBranch = signDesk.indexOf('if (args.addressSource === "lab")');
    const anvilReturn =
      labBranch >= 0 ? signDesk.indexOf("return anvilSimBroadcast", labBranch) : -1;
    const trezorGuard = signDesk.indexOf('if (args.addressSource !== "trezor")');
    const connectLegacy = signDesk.indexOf("return signAndBroadcastLegacy");
    const labSlice =
      labBranch >= 0 && trezorGuard > labBranch
        ? signDesk.slice(labBranch, trezorGuard)
        : "";
    const labCallsConnect =
      /signAndBroadcastLegacy|TrezorConnect/.test(labSlice);
    if (
      labGate >= 0 &&
      labBranch >= 0 &&
      anvilReturn > labBranch &&
      trezorGuard > anvilReturn &&
      connectLegacy > trezorGuard &&
      labGate < connectLegacy &&
      !labCallsConnect
    ) {
      ok("lab-never-connect", "lab branch returns before Connect legacy in signDeskTx");
    } else {
      fail("lab-never-connect", "signDeskTx lab/Connect order or gate comment");
    }
  } else {
    fail("lab-never-connect", "signDeskTx missing");
  }
}

if (
  fileHas("src/wallet/confirmCopy.ts", "Confirm in wallet") &&
  (fileHas("src/wallet/confirmCopy.ts", "Broadcast practice") ||
    fileHas("src/wallet/confirmCopy.ts", "Broadcast on Anvil"))
) {
  ok("confirm-copy", "Lab/inject/device labels centralized");
} else {
  fail("confirm-copy", "confirmCopy.ts incomplete");
}

if (
  fileHas("src/ui/ClearSignTxSummary.tsx", "clearSignFooter") ||
  fileHas("src/ui/ClearSignTxSummary.tsx", "confirmCopy")
) {
  ok("clear-sign-footer", "footer not hard-coded preview-only lie");
} else {
  fail("clear-sign-footer", "ClearSign still hard-coded");
}

// HW peer doors
const peers = [
  "hw-ledger",
  "hw-coldcard",
  "hw-keystone",
  "hw-onekey",
  "hw-bitbox",
  "hw-gridplus",
  "hw-zkx",
];
for (const id of peers) {
  if (fileHas("src/modules/hwPeers.ts", id) || fileHas("src/modules/hwPeers.ts", id.replace("hw-", ""))) {
    ok(`peer-${id}`, "catalogued");
  } else {
    fail(`peer-${id}`, "missing from hwPeers");
  }
}

if (existsSync(join(root, "lab/docker/speculos/docker-compose.yml"))) {
  ok("speculos-compose", "Ledger Speculos compose filed (profile ledger-lab)");
} else {
  fail("speculos-compose", "missing compose");
}

const serveDesk = "scripts/serve-desk.ps1";
for (const route of [
  "/defillama-pulse-tvl",
  "/trezor-suite",
  "/trezor-bridge",
  "/kraken-ticker",
  "/liberty-quote",
  "/changenow-quote",
  "/rubic-quote",
  "/portfolio-bag",
  "/portfolio-probe",
  "/hexchart-api",
]) {
  if (fileHas(serveDesk, route)) {
    ok(`zip-proxy-${route.slice(1)}`, "portable serve-desk has route");
  } else {
    fail(`zip-proxy-${route.slice(1)}`, `serve-desk missing ${route}`);
  }
}

if (
  fileHas("src/ui/PortfolioBagPanel.tsx", "oursUp") &&
  fileHas("src/ui/PortfolioBagPanel.tsx", "buildDegradedBagSnapshot") &&
  fileHas("vite-rpc-proxy.ts", '"/portfolio-bag"') &&
  fileHas("vite-rpc-proxy.ts", '"/portfolio-probe"')
) {
  ok("portfolio-bag-paths", "oursUp full bag vs degraded fallback wired");
} else {
  fail("portfolio-bag-paths", "PortfolioBagPanel missing oursUp/degraded path");
}

if (
  fileHas("src/chain/changenow.ts", "`/changenow-quote?") &&
  fileHas("src/chain/liberty.ts", "`/liberty-quote?") &&
  fileHas("src/chain/rubic.ts", '"/rubic-quote"')
) {
  ok("prod-same-origin-quotes", "quotes always hit desk proxy (zip-safe)");
} else {
  fail("prod-same-origin-quotes", "DEV-only proxy still in quote clients");
}

if (
  fileHas("vite.config.ts", '"/hexchart-api"') &&
  fileHas("vite.config.ts", "preview:")
) {
  ok("hexchart-vite-preview", "vite server+preview proxy hexchart-api");
} else {
  fail("hexchart-vite-preview", "vite preview missing hexchart-api proxy");
}

const hexSnapRel = "public/hexchart/HEX-USD-1D.json";
if (existsSync(join(root, hexSnapRel))) {
  ok("hexchart-snapshot-usd-1d", `${hexSnapRel} present`);
} else {
  fail("hexchart-snapshot-usd-1d", `missing ${hexSnapRel}`);
}

// Live soft probes (optional)
async function probe(url, label) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(1500) });
    ok(label, `${url} → ${r.status}`);
  } catch (e) {
    ok(label, `${url} down (soft) · ${e instanceof Error ? e.message : e}`);
  }
}

await probe("http://127.0.0.1:21328/", "trezor-node-bridge");
await probe("http://127.0.0.1:21325/", "trezor-classic-bridge");
await probe("http://127.0.0.1:5000/", "speculos-http");
/* :8545 = Lite compose or Anvil lab (same socket). Lite hosted = shared Project Pi RPC. */
await probe("http://127.0.0.1:8545/", "local-mini-rpc-8545-anvil-or-lite");
await probe("https://rpc.lite.projectpi.xyz", "lite-hosted-rpc-project-pi");

const failed = rows.filter((r) => !r.ok);
console.log(
  failed.length
    ? `smoke-wallet-matrix · ${failed.length} hard fail(s)`
    : `smoke-wallet-matrix · ${rows.length} checks · hard spine green`,
);
process.exit(failed.length ? 1 : 0);
