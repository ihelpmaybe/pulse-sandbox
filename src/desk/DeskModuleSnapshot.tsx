import type { ModuleDef } from "../modules/registryTypes";

type SnapshotModule = Pick<ModuleDef, "id" | "kind" | "reality">;

/** Same-page consumers can parse this element's textContent after each desk update. */
export function DeskModuleSnapshot({
  nodes,
  registry,
}: {
  nodes: readonly { id: string }[];
  registry: ReadonlyMap<string, SnapshotModule>;
}) {
  const modules = nodes.map(node => {
    const module = registry.get(node.id);
    // Imported nodes can carry arbitrary IDs and data. Publish catalog metadata only.
    return module
      ? { id: module.id, kind: module.kind, reality: module.reality }
      : { id: null, kind: null, reality: "unknown" };
  });
  const json = JSON.stringify({ version: 1, modules }).replace(/</g, "\\u003c");
  return <script id="desk-module-snapshot" type="application/json">{json}</script>;
}
