import type { RegisteredShelfRow, ShelfModuleRow } from "./registryTypes";

export function moduleAuditIssues(module: ShelfModuleRow, registry: readonly ShelfModuleRow[]): string[] {
  const missing = (module.requires ?? []).filter(id => !registry.some(entry => entry.id === id));
  const issues: string[] = [];
  if (missing.length) issues.push(`Missing required modules: ${missing.join(", ")}.`);
  if (module.kind === "eco-door" && module.canSign) issues.push("Catalog door declares signing permission.");
  if (module.atlasStatus === "dead") issues.push("Catalog lists this module as dead.");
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
