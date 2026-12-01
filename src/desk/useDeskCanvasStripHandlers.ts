import { useCallback, type Dispatch, type SetStateAction } from "react";
import type { Edge, Node, ReactFlowInstance } from "@xyflow/react";
import { applyDeskModules } from "./applyDeskModules";
import { LOCKED_DESK_IDS } from "./deskLockedIds";
import { scheduleFitNewNodes } from "./scheduleFitNew";
import { MODULE_REGISTRY } from "../modules/registry";

type Args = {
  nodes: Node[];
  edges: Edge[];
  setNodes: Dispatch<SetStateAction<Node[]>>;
  setEdges: Dispatch<SetStateAction<Edge[]>>;
  removeModule: (id: string) => void;
  ensureLocked: () => void;
  rfRef: React.MutableRefObject<ReactFlowInstance | null>;
  setShelfDeskFocusId: Dispatch<SetStateAction<string | null>>;
  dropCount: React.MutableRefObject<number>;
};

export function useDeskCanvasStripHandlers({
  nodes,
  edges,
  setNodes,
  setEdges,
  removeModule,
  ensureLocked,
  rfRef,
  setShelfDeskFocusId,
  dropCount,
}: Args) {
  const onStripAddModules = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const applied = applyDeskModules(nodes, edges, ids);
      setNodes(applied.nodes.map((n) => ({ ...n, selected: false })));
      setEdges(applied.edges);
      dropCount.current += applied.addedIds.length;
      if (applied.addedIds.length > 0) {
        scheduleFitNewNodes(() => rfRef.current, applied.addedIds, {
          selectMode: "last",
        });
      }
    },
    [dropCount, edges, nodes, rfRef, setEdges, setNodes],
  );

  const onStripRemoveModules = useCallback(
    (ids: string[]) => {
      for (const id of ids) removeModule(id);
    },
    [removeModule],
  );

  const onStripFocusModules = useCallback(
    (ids: string[]) => {
      const onDesk = ids.filter((id) => nodes.some((n) => n.id === id));
      if (onDesk.length === 0) return;
      scheduleFitNewNodes(() => rfRef.current, onDesk, {
        onAfterSelect: (focused) => {
          const id = focused[focused.length - 1] ?? null;
          if (id && MODULE_REGISTRY.some((m) => m.id === id)) {
            setShelfDeskFocusId(id);
          }
        },
      });
    },
    [nodes, rfRef, setShelfDeskFocusId],
  );

  const onNodesDelete = useCallback(
    (deleted: Node[]) => {
      const blocked = deleted.some((n) => LOCKED_DESK_IDS.has(n.id));
      if (blocked) ensureLocked();
      /* hours-099 — deleting a card deletes its arrows */
      const gone = new Set(deleted.map((n) => n.id));
      if (gone.size === 0) return;
      setEdges((eds) =>
        eds.filter((e) => !gone.has(e.source) && !gone.has(e.target)),
      );
    },
    [ensureLocked, setEdges],
  );

  return {
    onStripAddModules,
    onStripRemoveModules,
    onStripFocusModules,
    onNodesDelete,
  };
}