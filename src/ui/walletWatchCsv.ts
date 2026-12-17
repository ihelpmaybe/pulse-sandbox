import type { HexStakeSummary } from "../chain/hexStakes";
import { EXPORT_NOTICE } from "../lib/exportNotice";
import type { WalletWatchBalRow } from "./WalletWatchBalances";

function shortAddr(a: string): string {
  const s = a.trim();
  if (s.length < 12) return s;
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}

function escCsv(s: string): string {
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildWalletWatchCsvLines(
  rows: WalletWatchBalRow[],
  watchAddr: string | null,
  hexStakes: HexStakeSummary | null,
  sourceChip?: string | null,
): string[] {
  const lines: string[] = [`# ${EXPORT_NOTICE}`, "# source: Pulse Sandbox Wallet Watch"];
  if (sourceChip) {
    lines.push(`# source chip: ${sourceChip.replace(/[\r\n]+/g, " ")}`);
  }
  lines.push("symbol,balance_usd_hint,price_usd,value_usd,quote_source,quote_observed_at");
  for (const r of rows) {
    if (r.zero) continue;
    const price =
      r.quote?.priced && r.quote.priceUsd != null
        ? String(r.quote.priceUsd)
        : "";
    const val = r.valueUsd != null ? String(r.valueUsd) : "";
    lines.push(
      [r.symbol, r.text, price, val, r.quote?.source ?? "", r.quote?.observedAt ?? ""].map(escCsv).join(","),
    );
  }
  if (hexStakes?.ok && hexStakes.stakeCount > 0) {
    lines.push(
      [
        escCsv("HEX_stakes"),
        escCsv(
          `${hexStakes.stakeCount} stakes · ≈${hexStakes.totalFormatted} HEX`,
        ),
        "",
        "",
        "",
        "",
      ].join(","),
    );
  }
  void watchAddr;
  return lines;
}

/** Download bag balances (+ optional HEX stake summary row). */
export function downloadWalletWatchCsv(
  rows: WalletWatchBalRow[],
  watchAddr: string | null,
  hexStakes: HexStakeSummary | null,
  sourceChip?: string | null,
): void {
  const lines = buildWalletWatchCsvLines(rows, watchAddr, hexStakes, sourceChip);
  const blob = new Blob([lines.join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const day = new Date().toISOString().slice(0, 10);
  a.download = `wallet-bag-${day}-${watchAddr ? shortAddr(watchAddr) : "empty"}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
