import type { DeskBagSnapshot } from "./portfolioBagCache";
import { EXPECT_DESK_CHAIN_ID } from "./deskPersist";
import type { WalkPackV1 } from "../modules/walkPack";

function csvCell(value: string | number | null | undefined): string {
  if (value == null) return "";
  if (typeof value === "number") return String(value);
  const text = /^\s*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function portfolioReport(snapshot: DeskBagSnapshot) {
  const rows = snapshot.holdings.map(h =>
    [h.symbol, h.tokenAddress, h.kind, h.amount, h.priced ? h.usd : null,
      h.quote?.priceUsd, h.quote?.source, h.quote?.observedAt, snapshot.address, snapshot.at].map(csvCell).join(","),
  );
  // Scanner snapshots are PulseChain-specific. Older and fallback snapshots
  // carry no chain ID, so they cannot supply a walk pack's chain provenance.
  const walkPack: WalkPackV1 | undefined = snapshot.source === "ours" ? {
    v: 1,
    walk: {
      id: "portfolio-snapshot",
      title: "Review portfolio holdings",
      steps: [{
        id: "review-holdings", kind: "data", label: "Review recorded holdings",
        detail: "Open the portfolio snapshot to inspect amounts and USD values at the recorded time.",
      }],
    },
    data: { bag: snapshot },
    provenance: {
      generator: "pulse-sandbox",
      generatedAt: new Date().toISOString(),
      chainId: EXPECT_DESK_CHAIN_ID,
      sources: ["pulse-portfolio"],
    },
  } : undefined;
  return {
    version: 1,
    files: {
      ...(walkPack && { "walk-pack.json": JSON.stringify(walkPack, null, 2) }),
      "portfolio.json": JSON.stringify(snapshot, null, 2),
      "holdings.csv": ["symbol,token_address,kind,amount,value_usd,price_usd,quote_source,quote_observed_at,wallet_address,snapshot_at", ...rows].join("\r\n"),
      "summary.md": [
        "# Portfolio snapshot",
        "",
        `Wallet: ${snapshot.address}`,
        `Observed: ${snapshot.at}`,
        `Source: ${snapshot.source ?? "unknown"}`,
        `Holdings: ${rows.length}`,
        `Priced total (USD): ${snapshot.pricedUsd}`,
        `Unpriced holdings: ${snapshot.unpricedCount}`,
      ].join("\n\n"),
    },
  };
}
