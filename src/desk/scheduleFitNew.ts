import type { ReactFlowInstance } from "@xyflow/react";
import { DESK_MIN_ZOOM } from "./deskEdgeDefaults";

const DEBOUNCE_MS = 180;
const FIT_DURATION_MS = 220;

let timer: ReturnType<typeof setTimeout> | null = null;
let rafId: number | null = null;
let scheduleToken = 0;
const pendingIds = new Set<string>();
let pendingSelectMode: FitNewOptions["selectMode"] | undefined = undefined;
let pendingOnAfterSelect: ((nodeIds: string[]) => void) | null = null;
let getRf: (() => ReactFlowInstance | null) | null = null;

export type FitNewOptions = {
  /** After fitView + optional single-node highlight (shelf sync). */
  onAfterSelect?: (nodeIds: string[]) => void;
  /**
   * Select mode after fit.
   * - `none` (default for tidy / whole-desk): clear selection so cards drag alone
   * - `last`: highlight only the last id (shelf / Suggest add)
   * - `all`: legacy multi-select — avoid; multi-select makes drag move the whole pile
   */
  selectMode?: "none" | "last" | "all";
};

function cancelPendingRaf(): void {
  if (rafId !== null && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(rafId);
  }
  rafId = null;
}

/** Debounced fitView on recently shelf-added nodes (coalesces rapid multi-adds). */
export function scheduleFitNewNodes(
  resolveRf: () => ReactFlowInstance | null,
  nodeIds: string[],
  opts?: FitNewOptions,
): void {
  getRf = resolveRf;
  for (const id of nodeIds) pendingIds.add(id);
  if (opts?.selectMode !== undefined) {
    pendingSelectMode = opts.selectMode;
  }
  if (opts?.onAfterSelect !== undefined) {
    pendingOnAfterSelect = opts.onAfterSelect;
  }
  if (pendingIds.size === 0) return;

  if (timer !== null) clearTimeout(timer);
  cancelPendingRaf();
  const token = ++scheduleToken;

  timer = setTimeout(() => {
    const ids = [...pendingIds];
    const selectMode =
      pendingSelectMode ?? (ids.length > 2 ? "none" : "last");
    const onAfterSelect = pendingOnAfterSelect;
    pendingIds.clear();
    pendingSelectMode = undefined;
    pendingOnAfterSelect = null;
    timer = null;

    if (token !== scheduleToken || ids.length === 0) return;
    const runFit = () => {
      rafId = null;
      if (token !== scheduleToken) return;
      const rf = getRf?.() ?? null;
      if (!rf) return;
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
        .then(
          () => {
            if (token !== scheduleToken) return;
            const liveRf = getRf?.() ?? null;
            if (!liveRf) return;
            const last = ids[ids.length - 1];
            liveRf.setNodes((nds) =>
              nds.map((n) => {
                let selected = false;
                if (selectMode === "all") selected = ids.includes(n.id);
                else if (selectMode === "last") selected = n.id === last;
                return { ...n, selected };
              }),
            );
            onAfterSelect?.(ids);
          },
          () => undefined,
        );
    };
    if (typeof requestAnimationFrame === "function") {
      rafId = requestAnimationFrame(runFit);
    } else {
      runFit();
    }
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
  scheduleToken += 1;
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
  cancelPendingRaf();
  pendingIds.clear();
  pendingSelectMode = undefined;
  pendingOnAfterSelect = null;
  getRf = null;
}
