import type { RegisteredShelfRow, ShelfModuleRow } from "./registryTypes";
import { dataProTierViolation } from "./operatorEquality";

// Desk-maintained approvals. Record the exact module version after review.
const reviewedVersions = new Map<string, string>();

/** Local factories run as trusted dev code. Check the panel and dependency
 * routes the desk itself will expose when it installs their shelf rows. */
export function registerLocalModules(builtins: ShelfModuleRow[], local: ShelfModuleRow[]) {
  const candidates = new Map(builtins.map(row => [row.id, row]));
  const accepted: ShelfModuleRow[] = [];
  for (const row of local) {
    if (!row?.id || typeof row.make !== "function" || typeof row.canSign !== "boolean" || candidates.has(row.id)) {
      console.warn("Skipped invalid or duplicate local desk module", row?.id);
      continue;
    }
    const proTier = dataProTierViolation(row as ShelfModuleRow & Record<string, unknown>);
    if (proTier) {
      console.warn("Skipped local desk module with data Pro tier", row.id, proTier);
      continue;
    }
    candidates.set(row.id, row);
    accepted.push(row);
  }

  const signingKinds = new Set(builtins.filter(row => row.canSign).map(row => row.kind));
  function allowsReadOnly(row: ShelfModuleRow, seen: Set<string>): boolean {
    if (seen.has(row.id)) return true;
    seen.add(row.id);
    if (row.canSign || signingKinds.has(row.kind)) return false;
    return (row.requires ?? []).every(id => {
      const dependency = candidates.get(id);
      return dependency !== undefined && allowsReadOnly(dependency, seen);
    });
  }

  const registered: RegisteredShelfRow[] = [...builtins];
  for (const row of accepted) {
    if (!row.canSign && !allowsReadOnly(row, new Set())) {
      console.warn("Skipped read-only local module with a signing panel or unsafe dependency", row.id);
      continue;
    }
    registered.push({
      ...row,
      communityReview: row.moduleVersion && reviewedVersions.get(row.id) === row.moduleVersion
        ? "Reviewed"
        : "Unverified",
      make(position) {
        const node = row.make(position);
        if (node.type === row.kind && node.id === row.id) return node;
        console.warn("Local module factory disagrees with its manifest", row.id);
        return { id: row.id, type: "default", position, data: { label: "Module blocked: panel or ID differs from manifest." } };
      },
    });
  }
  return registered;
}
