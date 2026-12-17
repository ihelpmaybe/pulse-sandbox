import { useCallback, useState, useEffect } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  useStore,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import {
  ECOSYSTEM_ATLAS_MODULE,
  defaultAtlasNodeData,
  type EcosystemAtlasNodeData,
} from "./modules/ecoDoor";
import type { ModuleDef } from "./modules/registryTypes";
import {
  atlasDeskModuleId,
  capitalReviewStatus,
  isShelfPinnedCatalogId,
  type EcosystemItem,
} from "./modules/ecosystemCatalog";
import { EcosystemAtlasPanel } from "./ui/EcosystemAtlasPanel";
import { makeEcoDoorNode } from "./EcoDoorNode";

export type EcosystemAtlasFlowNode = Node<
  EcosystemAtlasNodeData,
  "ecosystem-atlas"
>;

/**
 * Atlas owns add-to-map for catalog rows.
 * Deep/entry → registry make (dynamic import avoids cycle); atlas-only → eco-door.
 */
export function EcosystemAtlasNode({
  data,
}: NodeProps<EcosystemAtlasFlowNode>) {
  const { getNodes, setNodes, fitView } = useReactFlow();

  const [registry, setRegistry] = useState<readonly ModuleDef[]>([]);
  const [registryError, setRegistryError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    import("./modules/registry")
      .then(({ MODULE_REGISTRY }) => {
        if (cancelled) return;
        setRegistry(MODULE_REGISTRY);
        setRegistryError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setRegistryError(
          err instanceof Error && err.message
            ? err.message
            : "Could not load module registry.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  const onMapIds = useStore(
    (state) => new Set(state.nodeLookup.keys()),
    (a, b) => a.size === b.size && [...a].every((id) => b.has(id)),
  );

  const focusExistingNode = useCallback(
    (existing: Node) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === existing.id
            ? { ...n, selected: true }
            : { ...n, selected: false },
        ),
      );
      window.requestAnimationFrame(() => {
        void fitView({
          nodes: [existing],
          padding: 0.35,
          duration: 280,
        });
      });
    },
    [fitView, setNodes],
  );

  const onAddItem = useCallback(
    (item: EcosystemItem) => {
      const status = capitalReviewStatus(item, registry);
      if (status === "dead" || status === "unverified") return;
      const nodes = getNodes();
      const ids = new Set(nodes.map((n) => n.id));
      const base = {
        x: 120 + (nodes.length % 6) * 40,
        y: 80 + Math.floor(nodes.length / 6) * 40,
      };

      if (
        !isShelfPinnedCatalogId(item.id) &&
        item.moduleId &&
        (item.wired === "deep" || item.wired === "entry")
      ) {
        /* ProveX rail rows: re-select even when bridge-provex is already on map */
        if (
          item.moduleId === "bridge-provex" &&
          item.id.startsWith("provex-rail-") &&
          ids.has("bridge-provex")
        ) {
          const railId = item.id.replace("provex-rail-", "");
          const existing = nodes.find((n) => n.id === "bridge-provex");
          setNodes((nds) =>
            nds.map((n) =>
              n.id === "bridge-provex"
                ? {
                    ...n,
                    selected: true,
                    data: {
                      ...(n.data as object),
                      activeRailId: railId,
                    },
                  }
                : { ...n, selected: false },
            ),
          );
          if (existing) {
            window.requestAnimationFrame(() => {
              void fitView({
                nodes: [existing],
                padding: 0.35,
                duration: 280,
              });
            });
          }
          return;
        }
        if (ids.has(item.moduleId)) {
          const existing = nodes.find((n) => n.id === item.moduleId);
          if (existing) focusExistingNode(existing);
          return;
        }
        const mod = registry.find((m) => m.id === item.moduleId);
        if (!mod) return;
        setNodes((nds) => {
          if (nds.some((n) => n.id === mod.id)) return nds;
          const node = mod.make(base);
          if (
            mod.id === "bridge-provex" &&
            item.id.startsWith("provex-rail-")
          ) {
            const railId = item.id.replace("provex-rail-", "");
            return [
              ...nds,
              {
                ...node,
                selected: true,
                data: {
                  ...(node.data as object),
                  activeRailId: railId,
                },
              },
            ];
          }
          return [...nds, { ...node, selected: true }];
        });
        window.requestAnimationFrame(() => {
          void fitView({ padding: 0.2, duration: 200 });
        });
        return;
      }

      const ecoId = atlasDeskModuleId(item);
      const existing =
        nodes.find((n) => n.id === ecoId) ??
        (item.moduleId ? nodes.find((n) => n.id === item.moduleId) : undefined);
      if (existing) {
        focusExistingNode(existing);
        return;
      }
      const door = makeEcoDoorNode(item.id, base);
      setNodes((nds) =>
        nds.some((n) => n.id === door.id)
          ? nds
          : [...nds, { ...door, selected: true }],
      );
      window.requestAnimationFrame(() => {
        void fitView({ padding: 0.2, duration: 200 });
      });
    },
    [fitView, focusExistingNode, getNodes, setNodes, registry],
  );

  return (
    <div className="react-flow__node-ecosystem-atlas">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">
          {data.label || ECOSYSTEM_ATLAS_MODULE.label}
        </div>
      </div>
      <div className="meta">{data.law || ECOSYSTEM_ATLAS_MODULE.law}</div>
      {registryError ? (
        <div className="warn nodrag" role="alert">
          Module registry unavailable ({registryError}).{" "}
          <button
            type="button"
            onClick={() => {
              setRegistryError(null);
              setLoadAttempt((n) => n + 1);
            }}
          >
            Retry
          </button>
        </div>
      ) : null}
      <EcosystemAtlasPanel registry={registry} onAddItem={onAddItem} onMapIds={onMapIds} />
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeEcosystemAtlasNode(
  position = { x: 40, y: 40 },
): EcosystemAtlasFlowNode {
  return {
    id: ECOSYSTEM_ATLAS_MODULE.id,
    type: ECOSYSTEM_ATLAS_MODULE.type,
    position,
    data: defaultAtlasNodeData(),
    deletable: true,
    /* Stay under corridor / venue nodes after Suggest Apply */
    zIndex: 0,
    style: { width: 400, zIndex: 0 },
  };
}
