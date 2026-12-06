import type { RegisteredShelfRow } from "../modules/registryTypes";
import { moduleAuditResult } from "../modules/moduleAudit";

export function DeskCommunityAudit({ registry, onMap }: {
  registry: readonly RegisteredShelfRow[];
  onMap: ReadonlySet<string>;
}) {
  const modules = registry.filter(m => m.communityReview && onMap.has(m.id));
  return (
    <details className="shelf-reality-key">
      <summary>Audit all community modules on this desk ({modules.length})</summary>
      {modules.length === 0 ? <p>No community modules on this desk.</p> : (
        <ul>
          {modules.map(m => {
            const { verdict, issues, warnings } = moduleAuditResult(m, registry);
            return <li key={m.id}>
              <strong>{m.label}</strong> ({m.id}) · Registry checks · {verdict}
              <div>{[...issues, ...warnings].join(" ") || "Required modules resolve and permission checks pass."}</div>
            </li>;
          })}
        </ul>
      )}
    </details>
  );
}
