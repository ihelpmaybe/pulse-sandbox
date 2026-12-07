/**
 * Fill E2 report templates from live reads / export packs (portfolio, stakes, walk audit).
 */
import type { HexStakeSummary } from "../chain/hexStakes";
import type { WalkPackV1 } from "../modules/walkPack";
import type { DeskBagSnapshot } from "./portfolioBagCache";

export const FILL_TEMPLATE_IDS = [
  "portfolio",
  "hex-stakes",
  "vault-loan",
  "fee-corridor",
  "walk-audit",
] as const;

export type FillTemplateId = (typeof FILL_TEMPLATE_IDS)[number];

function isDeskBagSnapshot(v: unknown): v is DeskBagSnapshot {
  const o = v as DeskBagSnapshot;
  return (
    !!o &&
    o.v === 1 &&
    typeof o.address === "string" &&
    Array.isArray(o.holdings)
  );
}

function parseWalkPack(raw: unknown): WalkPackV1 | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as WalkPackV1;
  if (o.v !== 1 || !o.walk || !o.provenance) return null;
  if (!Array.isArray(o.walk.steps)) return null;
  return o;
}

function parsePortfolioJson(raw: unknown): DeskBagSnapshot | null {
  if (isDeskBagSnapshot(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return isDeskBagSnapshot(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

/** Accept portfolio.json body, walk-pack, or portfolio-report bundle. */
export function extractPackSlices(pack: unknown): {
  bag: DeskBagSnapshot | null;
  walkPack: WalkPackV1 | null;
  hexStakes: HexStakeSummary | null;
  corridor: unknown;
} {
  let bag: DeskBagSnapshot | null = null;
  let walkPack: WalkPackV1 | null = null;
  let hexStakes: HexStakeSummary | null = null;
  let corridor: unknown;

  const directWalk = parseWalkPack(pack);
  if (directWalk) {
    walkPack = directWalk;
    bag = directWalk.data?.bag ?? null;
    corridor = directWalk.data?.corridor;
  } else if (pack && typeof pack === "object") {
    const o = pack as Record<string, unknown>;
    if (o.files && typeof o.files === "object") {
      const files = o.files as Record<string, string>;
      if (files["portfolio.json"]) {
        bag = parsePortfolioJson(files["portfolio.json"]);
      }
      if (files["walk-pack.json"]) {
        try {
          const wp = JSON.parse(files["walk-pack.json"]) as unknown;
          walkPack = parseWalkPack(wp);
        } catch {
          /* ignore */
        }
      }
    }
    if (!bag && o.bag) bag = parsePortfolioJson(o.bag);
    if (!bag) bag = parsePortfolioJson(pack);
    if (o.hexStakes) hexStakes = o.hexStakes as HexStakeSummary;
    if (o.corridor) corridor = o.corridor;
  }

  return { bag, walkPack, hexStakes, corridor };
}

export function fillPortfolioMarkdown(
  bag: DeskBagSnapshot,
  packHash?: string,
): string {
  const lines = bag.holdings.slice(0, 40).map((h) => {
    const usd =
      h.priced && h.usd != null && Number.isFinite(h.usd) ? `$${h.usd}` : "—";
    return `- ${h.symbol} (${h.kind}): ${h.amount} · USD ${usd}${h.quote?.source ? ` · ${h.quote.source}` : ""}`;
  });
  return [
    "# Portfolio",
    "",
    "## Provenance",
    "",
    `- Source: desk pack / portfolio.json`,
    `- Observed at (UTC): ${bag.at}`,
    `- Chain ID: 369`,
    `- Pack hash: ${packHash ?? "[from pack]"}`,
    "",
    "## Wallets and assets",
    "",
    `Wallet: ${bag.address}`,
    `Holdings: ${bag.holdings.length} · priced total USD ${bag.pricedUsd} · unpriced ${bag.unpricedCount}`,
    `Snapshot source: ${bag.source ?? "unknown"}`,
    "",
    "## Balances and valuation sources",
    "",
    lines.length ? lines.join("\n") : "_No holdings in pack._",
    "",
  ].join("\n");
}

export function fillHexStakesMarkdown(
  stakes: HexStakeSummary,
  wallet: string,
  packHash?: string,
): string {
  const body =
    stakes.ok === true
      ? stakes.rows
          .map(
            (r) =>
              `- Stake ${r.stakeId}: ${r.formattedHex} HEX · ${r.stakedDays} days (index ${r.index})`,
          )
          .join("\n")
      : `_Read error: ${stakes.error}_`;
  return [
    "# HEX stakes",
    "",
    "## Provenance",
    "",
    `- Source: live read / pack`,
    `- Observed at (UTC): ${new Date().toISOString()}`,
    `- Chain ID: 369`,
    `- Pack hash: ${packHash ?? "[from pack]"}`,
    "",
    "## Stake IDs and owners",
    "",
    `Owner: ${wallet}`,
    stakes.ok ? `On-chain count: ${stakes.stakeCount} (shown ${stakes.shown})` : "",
    "",
    "## Principal, shares and maturity",
    "",
    body,
    "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function fillWalkAuditMarkdown(
  walkPack: WalkPackV1,
  packHash?: string,
): string {
  const steps = walkPack.walk.steps
    .map((s, i) => `${i + 1}. **${s.label}** (${s.kind}) — ${s.detail ?? ""}`)
    .join("\n");
  const audit = walkPack.audit
    ? `Status: ${walkPack.audit.status}${walkPack.audit.notes ? ` · ${walkPack.audit.notes}` : ""}`
    : "No audit block in pack.";
  return [
    "# Walk audit",
    "",
    "## Provenance",
    "",
    `- Source: walk-pack.json`,
    `- Observed at (UTC): ${walkPack.provenance.generatedAt}`,
    `- Chain ID: ${walkPack.provenance.chainId}`,
    `- Pack hash: ${packHash ?? walkPack.provenance.sha256 ?? "[from pack]"}`,
    "",
    "## Steps and permissions",
    "",
    `Walk: ${walkPack.walk.title} (${walkPack.walk.id})`,
    "",
    steps,
    "",
    "## Findings and evidence",
    "",
    audit,
    "",
  ].join("\n");
}

export function fillFeeCorridorMarkdown(corridor: unknown, packHash?: string): string {
  const preview =
    corridor && typeof corridor === "object"
      ? JSON.stringify(corridor, null, 2).slice(0, 4000)
      : "_No corridor blob in pack._";
  return [
    "# Fee corridor",
    "",
    "## Provenance",
    "",
    "- Source: desk corridor export",
    `- Observed at (UTC): ${new Date().toISOString()}`,
    "- Chain ID: 369",
    `- Pack hash: ${packHash ?? "[from pack]"}`,
    "",
    "## Route and quote timestamps",
    "",
    "Embedded corridor JSON (truncated):",
    "",
    "```json",
    preview,
    "```",
    "",
    "## Gas and per-hop fees",
    "",
    "_Parse corridor blob for per-hop fees and quote stamps._",
    "",
  ].join("\n");
}

export function fillVaultLoanMarkdown(
  bag: DeskBagSnapshot | null,
  packHash?: string,
): string {
  return [
    "# Vault and loan health",
    "",
    "## Provenance",
    "",
    "- Source: pack (plug positions or module reads)",
    `- Observed at (UTC): ${bag?.at ?? new Date().toISOString()}`,
    "- Chain ID: 369",
    `- Pack hash: ${packHash ?? "[from pack]"}`,
    "",
    "## Collateral and debt",
    "",
    bag
      ? `Wallet ${bag.address} — use Liquid Loans / Phiat / Powercity plugs for trove rows.`
      : "_No wallet snapshot in pack._",
    "",
    "## Health factors and price sources",
    "",
    "_Attach phiat-lending or liquid-loans-vault position plugs from live reads._",
    "",
  ].join("\n");
}

export function fillTemplateFromPack(
  templateId: FillTemplateId,
  pack: unknown,
  opts?: { packHash?: string; hexStakes?: HexStakeSummary; wallet?: string },
): string {
  const slices = extractPackSlices(pack);
  const bag = slices.bag;
  const hash = opts?.packHash;
  const wallet = opts?.wallet ?? bag?.address ?? "0x0000000000000000000000000000000000000000";

  switch (templateId) {
    case "portfolio":
      if (!bag) throw new Error("Pack has no portfolio.json / bag snapshot.");
      return fillPortfolioMarkdown(bag, hash);
    case "hex-stakes": {
      const stakes = opts?.hexStakes ?? slices.hexStakes;
      if (!stakes) throw new Error("Pack has no hex stakes read.");
      return fillHexStakesMarkdown(stakes, wallet, hash);
    }
    case "walk-audit":
      if (!slices.walkPack) throw new Error("Pack has no walk-pack.json.");
      return fillWalkAuditMarkdown(slices.walkPack, hash);
    case "fee-corridor":
      return fillFeeCorridorMarkdown(slices.corridor, hash);
    case "vault-loan":
      return fillVaultLoanMarkdown(bag, hash);
    default:
      throw new Error(`Unknown template: ${templateId satisfies never}`);
  }
}