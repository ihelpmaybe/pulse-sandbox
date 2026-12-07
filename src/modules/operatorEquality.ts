/**
 * Operator equality — every install gets the same data modules.
 * A "Pro tier" that unlocks reads/tables is forbidden (B22).
 */

const BANNED_DATA_TIER_KEYS = [
  "proTier",
  "dataTier",
  "requiresPro",
  "paidData",
  "entitlement",
  "dataEntitlement",
] as const;

export const EQUAL_DATA_FACE = "equal data - no Pro tier";

/** Return a fail reason when a module/manifest tries to gate data behind Pro. */
export function dataProTierViolation(
  input: Record<string, unknown> | { id?: string; label?: string; notes?: string },
): string | null {
  const row = input as Record<string, unknown>;
  for (const key of BANNED_DATA_TIER_KEYS) {
    const value = row[key];
    if (value == null || value === false || value === "") continue;
    return `Data Pro tier field "${key}" is forbidden — every install gets the same data modules.`;
  }
  const blob = [row.id, row.label, row.notes]
    .filter((part): part is string => typeof part === "string")
    .join(" ");
  if (/\bpro\s*tier\b/i.test(blob) && /\b(unlock|subscribe|premium data|paid data)\b/i.test(blob)) {
    return "Module copy markets a Pro tier that unlocks data — forbidden.";
  }
  return null;
}
