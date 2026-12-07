import type { RegisteredShelfRow, ShelfModuleRow } from "./registryTypes";
import { dataProTierViolation } from "./operatorEquality";

export function moduleAuditIssues(module: ShelfModuleRow, registry: readonly ShelfModuleRow[]): string[] {
  const missing = (module.requires ?? []).filter(id => !registry.some(entry => entry.id === id));
  const issues: string[] = [];
  if (missing.length) issues.push(`Missing required modules: ${missing.join(", ")}.`);
  if (module.kind === "eco-door" && module.canSign) issues.push("Catalog door declares signing permission.");
  if (module.atlasStatus === "dead") issues.push("Catalog lists this module as dead.");
  const proTier = dataProTierViolation(module as ShelfModuleRow & Record<string, unknown>);
  if (proTier) issues.push(proTier);
  return issues;
}

export function moduleAuditResult(m: RegisteredShelfRow, registry: readonly ShelfModuleRow[]) {
  const issues = moduleAuditIssues(m, registry);
  const warnings: string[] = [];
  if (m.communityReview === "Unverified") warnings.push("Community module review is pending.");
  if (m.canSign) warnings.push("Module declares signing permission.");
  if (m.atlasStatus === "unverified" || m.atlasStatus === "reported") {
    warnings.push(`Catalog status is ${m.atlasStatus}.`);
  }
  const verdict = issues.length ? "Fail" : warnings.length ? "Warn" : "Pass";
  return { issues, warnings, verdict };
}

export function moduleAuditMarkdown(m: RegisteredShelfRow, result: ReturnType<typeof moduleAuditResult>): string {
  const fields = [
    `Module: ${m.label} (${m.id})`,
    `Kind: ${m.kind}`,
    `Signing declared: ${m.canSign ? "yes" : "no"}`,
    `Dependencies: ${m.requires?.join(", ") || "none"}`,
    ...result.issues.map(issue => `Issue: ${issue}`),
    ...result.warnings.map(warning => `Warning: ${warning}`),
  ];
  return [
    "# Module audit", "", "Scope: Desk registry declarations and dependency checks.",
    "", `**Registry verdict: ${result.verdict}**`, "",
    ...fields.map(field => "    " + field.replace(/\s+/g, " ")), "",
  ].join("\n");
}
