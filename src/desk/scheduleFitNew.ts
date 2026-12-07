import type { ReactFlowInstance } from "@xyflow/react";
import { DESK_MIN_ZOOM } from "./deskEdgeDefaults";

const DEBOUNCE_MS = 180;
const FIT_DURATION_MS = 220;

let timer: ReturnType<typeof setTimeout> | null = null;
const pendingIds = new Set<string>();
let getRf: (() => ReactFlowInstance | null) | null = null;

export type FitNewOptions = {
  /** After fitView + optional single-node highlight (Wave 400 #64 shelf sync). */
  onAfterSelect?: (nodeIds: string[]) => void;
  /**
   * Select mode after fit.
   * - `none` (default for tidy / whole-desk): clear selection so cards drag alone
   * - `last`: highlight only the last id (shelf / Suggest add)
   * - `all`: legacy multi-select — avoid; multi-select makes drag move the whole pile
   */
  selectMode?: "none" | "last" | "all";
};

/** Debounced fitView on recently shelf-added nodes (coalesces rapid multi-adds). */
export function scheduleFitNewNodes(
  resolveRf: () => ReactFlowInstance | null,
  nodeIds: string[],
  opts?: FitNewOptions,
): void {
  getRf = resolveRf;
  for (const id of nodeIds) pendingIds.add(id);
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    const ids = [...pendingIds];
    pendingIds.clear();
    timer = null;
    const rf = getRf?.() ?? null;
    if (!rf || ids.length === 0) return;
    const selectMode = opts?.selectMode ?? (ids.length > 2 ? "none" : "last");
    requestAnimationFrame(() => {
      const nodes = rf.getNodes().filter((n) => ids.includes(n.id));
      if (nodes.length === 0) return;
      void rf
        .fitView({
          nodes,
          padding: 0.35,
          duration: FIT_DURATION_MS,
          /* Stay above the absolute floor so Zoom Out stays usable after Tidy. */
          maxZoom: 1.15,
          minZoom: DESK_MIN_ZOOM,
        })
        .then(() => {
          const last = ids[ids.length - 1];
          rf.setNodes((nds) =>
            nds.map((n) => {
              let selected = false;
              if (selectMode === "all") selected = ids.includes(n.id);
              else if (selectMode === "last") selected = n.id === last;
              return { ...n, selected };
            }),
          );
          opts?.onAfterSelect?.(ids);
        });
    });
  }, DEBOUNCE_MS);
}

/** Clear multi-select so dragging one card doesn't drag the whole corridor. */
export function clearDeskSelection(
  resolveRf: () => ReactFlowInstance | null,
): void {
  const rf = resolveRf();
  if (!rf) return;
  rf.setNodes((nds) =>
    nds.some((n) => n.selected)
      ? nds.map((n) => (n.selected ? { ...n, selected: false } : n))
      : nds,
  );
}

export function clearFitNewSchedule(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  pendingIds.clear();
  getRf = null;
}
