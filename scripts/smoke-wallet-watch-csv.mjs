/**
 * WAVE-400 #30 — walletWatchCsv fixture row shape (no network).
 * Runs under both `node` and `tsx`.
 */
import { register } from "tsx/esm/api";

const unregister = register();
let buildWalletWatchCsvLines;
try {
  ({ buildWalletWatchCsvLines } = await import("../src/ui/walletWatchCsv.ts"));
} finally {
  unregister();
}

const rows = [
  {
    id: "pls",
    symbol: "PLS",
    logo: "/tokens/pls.png",
    text: "1.234",
    zero: false,
    quote: { priced: true, priceUsd: 0.00004, source: "dex" },
    valueUsd: 0.00004936,
    tokenScanUrl: null,
    addressScanUrl: null,
  },
];

const lines = buildWalletWatchCsvLines(rows, "0x0000000000000000000000000000000000000001", null, "Lab");
const noStakeLines = buildWalletWatchCsvLines(rows, null, null, "override");
const header = lines.find((l) => l.startsWith("symbol,"));
const source = lines.find((l) => l.startsWith("# source chip:"));

if (!header || !header.includes("symbol,balance_usd_hint")) {
  console.error("smoke-wallet-watch-csv: missing header row");
  process.exit(1);
}
if (!source || !source.includes("Lab")) {
  console.error("smoke-wallet-watch-csv: missing source chip comment");
  process.exit(1);
}
const dataRow = lines.find((l) => l.startsWith("PLS,"));
if (!dataRow || !dataRow.includes("1.234")) {
  console.error("smoke-wallet-watch-csv: missing PLS fixture row");
  process.exit(1);
}

if (noStakeLines.some((l) => l.startsWith("HEX_stakes"))) {
  console.error("smoke-wallet-watch-csv: empty stakes must omit HEX_stakes row");
  process.exit(1);
}

console.log("smoke-wallet-watch-csv: ok");