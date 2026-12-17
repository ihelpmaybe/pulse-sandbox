import type { DeskBagSnapshot } from "./portfolioBagCache";
import { EXPECT_DESK_CHAIN_ID } from "./deskPersist";
import type { WalkPackV1 } from "../modules/walkPack";

function csvCell(value: string | number | null | undefined): string {
  if (value == null) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  const text = /^\s*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + text.replaceAll('"', '""') + '"';
}

function pricingCoverageSvg(snapshot: DeskBagSnapshot): string {
  const total = snapshot.holdings.length;
  const priced = snapshot.holdings.filter(h => h.priced && h.usd != null && Number.isFinite(h.usd)).length;
  const width = total ? Number(((420 * priced) / total).toFixed(2)) : 0;
  const caption = total ? `${priced} priced / ${total - priced} unpriced` : "No holdings in snapshot";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="144" viewBox="0 0 480 144" role="img" aria-labelledby="title desc">
  <title id="title">Portfolio pricing coverage</title>
  <desc id="desc">${caption}</desc>
  <rect width="480" height="144" fill="white"/>
  <g font-family="sans-serif" fill="#172633">
    <text x="30" y="39" font-size="24">Portfolio pricing coverage</text>
    <text x="30" y="78" font-size="18">${caption}</text>
  </g>
  ${total ? `<rect x="30" y="99" width="420" height="18" fill="#d1d5db"/>
  <rect x="30" y="99" width="${width}" height="18" fill="#147d70"/>` : ""}
</svg>`;
}

export function portfolioReport(snapshot: DeskBagSnapshot, includeChart = false, exportedAt = new Date().toISOString()) {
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
      generatedAt: exportedAt,
      chainId: EXPECT_DESK_CHAIN_ID,
      sources: ["pulse-portfolio"],
    },
  } : undefined;
  const provenance = {
    generator: "pulse-sandbox@0.1.0",
    generatedAt: exportedAt,
    chainId: EXPECT_DESK_CHAIN_ID,
    sources: walkPack ? ["pulse-portfolio", "portfolio-report"] : ["pulse-portfolio"],
    packHash: undefined as string | undefined,
  };
  return {
    version: 1,
    provenance,
    files: {
      ...(includeChart && { "pricing-coverage.svg": pricingCoverageSvg(snapshot) }),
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
