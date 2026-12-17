import {
  useCallback, useEffect, useMemo, useRef, useState,
  type ChangeEvent, type Dispatch, type MouseEvent as ReactMouseEvent, type SetStateAction,
} from "react";
import {
  addEdge, reconnectEdge, useEdgesState, useNodesState,
  type Connection, type Edge, type Node, type OnConnect,
  type OnEdgesChange, type OnNodesChange, type OnReconnect, type ReactFlowInstance,
} from "@xyflow/react";
import { useDesk } from "./DeskContext";
import { buildSnapshot, ensureLockedCore, ensureStarterDesk, saveToLocalStorage } from "./deskPersist";
import { placeNearDeskAnchor } from "./placeNearFlow";
import { clearDeskSelection, scheduleFitNewNodes } from "./scheduleFitNew";
import { applyDeskModules, tidyAndWireDesk } from "./applyDeskModules";
import { mergeCorridorEdges, shouldSyncCorridorEdges } from "../fees/corridorEdges";
import { MODULE_REGISTRY, suiteWalletEdge, type ModuleDef } from "../modules/registry";
import { LOCKED_DESK_IDS } from "./deskLockedIds";
import { LABEL_MIN_ZOOM, useCorridorFlowEdges } from "./useCorridorFlowEdges";
import { useMoneyArrows } from "./useMoneyArrows";
import { deskHandEdgeFields } from "./deskEdgeDefaults";
import { useDeskCanvasPersistEffects } from "./useDeskCanvasPersistEffects";
import { useDeskCanvasStripHandlers } from "./useDeskCanvasStripHandlers";
import { TAPE_PAIRS } from "../modules/tapePairs";
import { routeWalkModuleIdsForDeskStamp } from "../modules/route-walk";
import { makeTapeNode } from "../TapeNode";

export type DeskCanvasApi = {
  nodes: Node[];
  onNodesChange: OnNodesChange;
  edges: Edge[];
  onEdgesChange: OnEdgesChange;
  flowEdges: Edge[];
  rfRef: React.MutableRefObject<ReactFlowInstance | null>;
  setRf: (inst: ReactFlowInstance | null) => void;
  onZoomChange: (z: number) => void;
  shelfOpen: boolean;
  setShelfOpen: Dispatch<SetStateAction<boolean>>;
  saveFlash: boolean;
  shelfDeskFocusId: string | null;
  onMap: Set<string>;
  onMinimapClick: (e: ReactMouseEvent, position: { x: number; y: number }) => void;
  onConnect: OnConnect;
  onReconnect: OnReconnect;
  addModule: (mod: ModuleDef) => void;
  removeModule: (id: string) => void;
  addBlank: () => void;
  resetDesk: () => void;
  unlockCards: () => void;
  tidyDesk: () => void;
  ensureLocked: () => void;
  /** Drop screenshot poster + Coinbase / Omni / PulseX corridor. */
  stampCexWalk: () => void;
  saveDesk: () => void;
  loadDesk: () => void;
  exportDesk: () => void;
  exportDeskWalk: () => void;
  openImport: () => void;
  onImportFile: (e: ChangeEvent<HTMLInputElement>) => Promise<void>;
  importInputRef: React.RefObject<HTMLInputElement | null>;
  onStripAddModules: (ids: string[]) => void;
  onStripRemoveModules: (ids: string[]) => void;
  onStripFocusModules: (ids: string[]) => void;
  onNodesDelete: (deleted: Node[]) => void;
};

export function useDeskCanvas(): DeskCanvasApi {
  const {
    rpcUrl,
    coinId,
    address,
    derivationPath,
    addressSource,
    chainId,
    setRpcUrl,
    setCoinId,
    setDeskChain,
    setAddress,
  } = useDesk();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [rf, setRf] = useState<ReactFlowInstance | null>(null);
  const rfRef = useRef<ReactFlowInstance | null>(null);
  rfRef.current = rf;
  const [shelfOpen, setShelfOpen] = useState(true);
  const [zoomShowsLabels, setZoomShowsLabels] = useState(true);
  const onZoomChange = useCallback((z: number) => {
    if (!Number.isFinite(z)) return;
    const next = z >= LABEL_MIN_ZOOM;
    setZoomShowsLabels((prev) => (prev === next ? prev : next));
  }, []);
  const blankCount = useRef(0);
  const dropCount = useRef(0);
  const tidyFitTimerRef = useRef<number | null>(null);
  const [shelfDeskFocusId, setShelfDeskFocusId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (tidyFitTimerRef.current !== null) {
        window.clearTimeout(tidyFitTimerRef.current);
      }
    };
  }, []);

  const onMap = useMemo(() => new Set(nodes.map((n) => n.id)), [nodes]);
  const selectedNodeCount = useMemo(
    () => nodes.filter((n) => n.selected).length,
    [nodes],
  );
  const flowEdges = useCorridorFlowEdges(
    nodes,
    edges,
    zoomShowsLabels,
    selectedNodeCount,
  );
  useMoneyArrows(nodes, edges, setEdges, address);

  const onMinimapClick = useCallback(
    (_event: ReactMouseEvent, position: { x: number; y: number }) => {
      const inst = rfRef.current;
      if (!inst) return;
      void inst.setCenter(position.x, position.y, {
        zoom: inst.getZoom(),
        duration: 200,
      });
    },
    [],
  );

  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      /* hours-108 — same card is not an arrow */
      if (connection.source === connection.target) return;
      setEdges((eds) =>
        addEdge(
          { ...connection, ...deskHandEdgeFields(), data: { hand: true } },
          eds,
        ),
      );
    },
    [setEdges],
  );

  const onReconnect: OnReconnect = useCallback(
    (oldEdge, newConnection) => {
      if (!newConnection.source || !newConnection.target) return;
      if (newConnection.source === newConnection.target) return;
      setEdges((eds) =>
        reconnectEdge(oldEdge, newConnection, eds, {
          shouldReplaceId: false,
        }).map((edge) =>
          edge.id === oldEdge.id
            ? { ...edge, data: { ...(edge.data as object | undefined), hand: true } }
            : edge,
        ),
      );
    },
    [setEdges],
  );

  const placeNearView = useCallback(() => {
    dropCount.current += 1;
    const liveNodes = rfRef.current?.getNodes() ?? nodes;
    return placeNearDeskAnchor(liveNodes, dropCount.current);
  }, [nodes]);

  const addModule = useCallback(
    (mod: ModuleDef) => {
      const liveNodes = rfRef.current?.getNodes() ?? nodes;
      const base = placeNearView();
      const needsTrezorEdge =
        mod.id === "trezor-wallet" ||
        (mod.requires ?? []).includes("trezor-suite");
      const needsCorridor =
        shouldSyncCorridorEdges(mod.id) ||
        (mod.requires ?? []).some((id) => shouldSyncCorridorEdges(id));

      const existingIds = new Set(liveNodes.map((n) => n.id));
      const nodesToAdd: Node[] = [];
      const addedIds: string[] = [];
      const reqs = mod.requires ?? [];
      for (let i = 0; i < reqs.length; i += 1) {
        const depId = reqs[i]!;
        if (existingIds.has(depId)) continue;
        const dep = MODULE_REGISTRY.find((m) => m.id === depId);
        if (!dep) continue;
        existingIds.add(depId);
        nodesToAdd.push(dep.make({ x: base.x - 40, y: base.y - 100 - i * 40 }));
        addedIds.push(depId);
      }
      if (!existingIds.has(mod.id)) {
        existingIds.add(mod.id);
        nodesToAdd.push(mod.make(base));
        addedIds.push(mod.id);
      }

      if (nodesToAdd.length > 0) {
        setNodes((nds) => {
          const present = new Set(nds.map((n) => n.id));
          const fresh = nodesToAdd.filter((n) => !present.has(n.id));
          return fresh.length > 0 ? [...nds, ...fresh] : nds;
        });
      }

      if (needsCorridor || needsTrezorEdge) {
        const onDesk = new Set(existingIds);
        setEdges((eds) => {
          let merged = needsCorridor ? mergeCorridorEdges(eds, onDesk) : eds;
          if (
            needsTrezorEdge &&
            !merged.some((e) => e.id === "e-suite-wallet")
          ) {
            merged = [...merged, suiteWalletEdge()];
          }
          return merged;
        });
      }

      if (addedIds.length > 0) {
        const focusId = addedIds[addedIds.length - 1] ?? null;
        scheduleFitNewNodes(() => rfRef.current, addedIds, {
          onAfterSelect: (ids) => {
            const id = ids[ids.length - 1] ?? focusId;
            if (id && MODULE_REGISTRY.some((m) => m.id === id)) {
              setShelfDeskFocusId(id);
            }
          },
        });
      }
    },
    [nodes, placeNearView, setEdges, setNodes],
  );

  const removeModule = useCallback(
    (id: string) => {
      if (LOCKED_DESK_IDS.has(id)) return;
      setNodes((nds) => nds.filter((n) => n.id !== id));
      setEdges((eds) =>
        eds.filter((e) => e.source !== id && e.target !== id),
      );
    },
    [setEdges, setNodes],
  );

  const addBlank = useCallback(() => {
    blankCount.current += 1;
    const id = `blank-${blankCount.current}`;
    const position = placeNearView();
    setNodes((nds) => [
      ...nds,
      {
        id,
        type: "blank",
        position,
        data: { label: `Blank ${blankCount.current}` },
      },
    ]);
    scheduleFitNewNodes(() => rfRef.current, [id]);
  }, [placeNearView, setNodes]);

  const resetDesk = useCallback(() => {
    const removable = nodes.filter((n) => !LOCKED_DESK_IDS.has(n.id)).length;
    const msg =
      removable > 3
        ? `Reset clears ${removable} modules/doors (and all links). PulseChain network only — use Starter desk for the swap set. Cannot undo — Continue?`
        : "Reset clears the canvas to PulseChain network only. Starter desk adds PulseX and Trezor. Continue?";
    if (!window.confirm(msg)) {
      return;
    }
    const core = ensureLockedCore([], []);
    setNodes(core.nodes);
    setEdges(core.edges);
    blankCount.current = 0;
    dropCount.current = 0;
    saveToLocalStorage(
      buildSnapshot(core.nodes, core.edges, {
        rpcUrl,
        coinId,
        address,
        derivationPath,
        addressSource,
        chainId,
      }),
    );
  }, [
    address,
    addressSource,
    nodes,
    coinId,
    chainId,
    derivationPath,
    rpcUrl,
    setEdges,
    setNodes,
  ]);

  const unlockCards = useCallback(() => {
    setNodes((nds) =>
      nds.some((n) => n.selected)
        ? nds.map((n) => (n.selected ? { ...n, selected: false } : n))
        : nds,
    );
    clearDeskSelection(() => rfRef.current);
  }, [setNodes]);

  const tidyDesk = useCallback(() => {
    /* Prefer live RF graph so rapid Tidy + add does not use a stale closure. */
    const inst = rfRef.current;
    const liveNodes = inst?.getNodes() ?? nodes;
    const liveEdges = inst?.getEdges() ?? edges;
    const wired = tidyAndWireDesk(liveNodes, liveEdges);
    const nextNodes = wired.nodes.map((n) =>
      n.selected ? { ...n, selected: false } : n,
    );
    setNodes(nextNodes);
    setEdges(wired.edges);
    const ids = nextNodes.map((n) => n.id);
    if (tidyFitTimerRef.current !== null) {
      window.clearTimeout(tidyFitTimerRef.current);
    }
    tidyFitTimerRef.current = window.setTimeout(() => {
      tidyFitTimerRef.current = null;
      if (ids.length > 0) {
        scheduleFitNewNodes(() => rfRef.current, ids, { selectMode: "none" });
      }
    }, 40);
  }, [edges, nodes, setEdges, setNodes]);

  const ensureLocked = useCallback(() => {
    const inst = rfRef.current;
    const liveNodes = inst?.getNodes() ?? nodes;
    const liveEdges = inst?.getEdges() ?? edges;
    const starter = ensureStarterDesk(liveNodes, liveEdges);
    const wired = tidyAndWireDesk(starter.nodes, starter.edges);
    setNodes(wired.nodes.map((n) => ({ ...n, selected: false })));
    setEdges(wired.edges);
    scheduleFitNewNodes(
      () => rfRef.current,
      wired.nodes.map((n) => n.id),
      { selectMode: "none" },
    );
  }, [edges, nodes, setEdges, setNodes]);

  const stampCexWalk = useCallback(() => {
    /* Walk lives inside Coinbase door — not a separate map module. */
    const inst = rfRef.current;
    const liveNodes = inst?.getNodes() ?? nodes;
    const liveEdges = inst?.getEdges() ?? edges;
    const stamped = applyDeskModules(liveNodes, liveEdges, [
      ...routeWalkModuleIdsForDeskStamp(),
    ]);
    setNodes(
      stamped.nodes.map((n) => {
        const eth = n.id === "network-ethereum";
        return {
          ...n,
          selected: eth,
          data: eth
            ? {
                ...(n.data as object),
                armCue:
                  "Coinbase path on map — Arm Ethereum here before Omni / withdraw",
              }
            : n.data,
        };
      }),
    );
    setEdges(stamped.edges);
    scheduleFitNewNodes(
      () => rfRef.current,
      stamped.addedIds.length
        ? stamped.addedIds
        : ["onramp-coinbase", "network-ethereum", "pulse-bridge"],
      { selectMode: "none" },
    );
  }, [edges, nodes, setEdges, setNodes]);

  const {
    saveFlash,
    saveDesk,
    loadDesk,
    exportDesk,
    exportDeskWalk,
    openImport,
    onImportFile,
    importInputRef,
  } = useDeskCanvasPersistEffects({
    nodes,
    edges,
    blankCount,
    setNodes,
    setEdges,
    setRpcUrl,
    setCoinId,
    setDeskChain,
    setAddress,
    rpcUrl,
    coinId,
    address,
    derivationPath,
    addressSource,
    chainId,
  });

  const openedTapeLink = useRef(false);
  useEffect(() => {
    if (!rf || openedTapeLink.current) return;
    openedTapeLink.current = true;
    const id = new URLSearchParams(window.location.search).get("tape");
    if (!TAPE_PAIRS.some((coin) => coin.id === id)) return;
    const tape = makeTapeNode(placeNearView());
    setNodes((current) => {
      const existing = current.some((node) => node.id === tape.id);
      return (existing ? current : [...current, tape]).map((node) =>
        node.id === tape.id ? { ...node, data: { ...node.data, openId: id } } : node);
    });
    scheduleFitNewNodes(() => rfRef.current, [tape.id]);
  }, [rf, placeNearView, setNodes]);

  const {
    onStripAddModules,
    onStripRemoveModules,
    onStripFocusModules,
    onNodesDelete,
  } = useDeskCanvasStripHandlers({
    nodes,
    edges,
    setNodes,
    setEdges,
    removeModule,
    ensureLocked,
    rfRef,
    setShelfDeskFocusId,
    dropCount,
  });

  return {
    nodes,
    onNodesChange,
    edges,
    onEdgesChange,
    flowEdges,
    rfRef,
    setRf,
    onZoomChange,
    shelfOpen,
    setShelfOpen,
    saveFlash,
    shelfDeskFocusId,
    onMap,
    onMinimapClick,
    onConnect,
    onReconnect,
    addModule,
    removeModule,
    addBlank,
    resetDesk,
    unlockCards,
    tidyDesk,
    ensureLocked,
    stampCexWalk,
    saveDesk,
    loadDesk,
    exportDesk,
    exportDeskWalk,
    openImport,
    onImportFile,
    importInputRef,
    onStripAddModules,
    onStripRemoveModules,
    onStripFocusModules,
    onNodesDelete,
  };
}
