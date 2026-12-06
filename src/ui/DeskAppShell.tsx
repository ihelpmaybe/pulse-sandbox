import { useEffect, useState } from "react";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Viewport,
} from "@xyflow/react";
import { DeskStrip } from "../desk/DeskStrip";
import { deskNodeTypes } from "../desk/nodeTypes";
import { minimapNodeColor } from "../desk/minimapReality";
import type { DeskCanvasApi } from "../desk/useDeskCanvas";
import { DESK_STORAGE_KEY } from "../desk/deskPersist";
import { ModuleShelf } from "../ModuleShelf";
import { DeskChromeMenu } from "./DeskChromeMenu";
import { DeskDonateChip } from "./DeskDonateChip";
import { DeskSignerMenu } from "./DeskSignerMenu";
import { RpcCorner } from "./RpcCorner";
import { DeskUpdateChip } from "./DeskUpdateChip";

const nodeTypes = deskNodeTypes;

type DeskAppShellProps = DeskCanvasApi;

const viewportKey = "pulse-sandbox-desk-viewport";

function loadViewport(): Viewport | undefined {
  try {
    if (!localStorage.getItem(DESK_STORAGE_KEY)) return;
    const v = JSON.parse(localStorage.getItem(viewportKey) ?? "null");
    if (v && Number.isFinite(v.x) && Number.isFinite(v.y) &&
        Number.isFinite(v.zoom) && v.zoom >= 0.12 && v.zoom <= 2) {
      return { x: v.x, y: v.y, zoom: v.zoom };
    }
  } catch { /* Storage unavailable or malformed. */ }
}

export function DeskAppShell(props: DeskAppShellProps) {
  const [initialViewport] = useState(loadViewport);
  const {
    nodes,
    onNodesChange,
    flowEdges,
    onEdgesChange,
    onConnect,
    onReconnect,
    setRf,
    setZoom,
    shelfOpen,
    setShelfOpen,
    saveFlash,
    shelfDeskFocusId,
    onMap,
    onMinimapClick,
    addModule,
    removeModule,
    addBlank,
    resetDesk,
    unlockCards,
    tidyDesk,
    saveDesk,
    loadDesk,
    exportDesk,
    openImport,
    onImportFile,
    importInputRef,
    onNodesDelete,
  } = props;

  const publicDemo =
    typeof window !== "undefined" &&
    window.location.hostname.endsWith("github.io");

  useEffect(() => {
    if (!publicDemo) return;
    document.title = "Pulse Sandbox demo";
  }, [publicDemo]);

  return (
    <div data-desk-theme className={`app${shelfOpen ? " with-shelf" : ""}`}>
      <header className="topbar">
        <div className="topbar-row topbar-primary">
          <div className="topbar-brand">
            <h1>
              Pulse{" "}
              <span className="brand-alpha">
                {publicDemo ? "demo" : "alpha"}
              </span>
            </h1>
            <DeskDonateChip />
            <DeskUpdateChip />
          </div>
          <DeskSignerMenu />
          <div className="spacer" />
          <RpcCorner />
          <button
            type="button"
            className="topbar-modules-btn"
            onClick={() => setShelfOpen((v) => !v)}
            title="Show or hide the module shelf"
          >
            {shelfOpen ? "Hide modules" : "Modules"}
          </button>
          <DeskChromeMenu
            onSave={saveDesk}
            onExport={exportDesk}
            onOpenImport={openImport}
            importInputRef={importInputRef}
            onImportFile={onImportFile}
            onTidyDesk={tidyDesk}
            onUnlockCards={unlockCards}
            onAddBlank={addBlank}
            onResetDesk={resetDesk}
            onLoadDesk={loadDesk}
          />
        </div>
        <div className="topbar-row topbar-status">
          <DeskStrip nodes={nodes} saveFlash={saveFlash} />
        </div>
        <p className="desk-phone-hint">
          Use a desktop to arrange cards and connect them with arrows.
        </p>
      </header>
      <div className="workspace">
        {shelfOpen ? (
          <ModuleShelf
            onMap={onMap}
            onAdd={addModule}
            onRemove={removeModule}
            deskFocusModuleId={shelfDeskFocusId}
          />
        ) : null}
        <div className="canvas">
          <ReactFlow
            nodes={nodes}
            edges={flowEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onReconnect={onReconnect}
            edgesReconnectable
            onInit={(inst) => {
              setRf(inst);
              setZoom(inst.getZoom());
            }}
            onMove={(_e, viewport) => setZoom(viewport.zoom)}
            onMoveEnd={(_event, viewport) => {
              try { localStorage.setItem(viewportKey, JSON.stringify(viewport)); } catch { /* Private mode. */ }
            }}
            defaultViewport={initialViewport}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={{
              type: "smoothstep",
              animated: false,
              interactionWidth: 40,
              style: { stroke: "#e0b84a", strokeWidth: 3 },
              markerEnd: {
                type: "arrowclosed",
                color: "#e0b84a",
                width: 18,
                height: 18,
              },
            }}
            minZoom={0.12}
            maxZoom={2}
            fitView={!initialViewport}
            deleteKeyCode={["Backspace", "Delete"]}
            onNodesDelete={onNodesDelete}
          >
            <Background gap={20} size={1} />
            <Controls />
            <MiniMap
              pannable
              zoomable
              bgColor="#0c0e12"
              maskColor="rgba(12, 14, 18, 0.72)"
              onClick={onMinimapClick}
              nodeColor={(node) => minimapNodeColor(node.id)}
            />
          </ReactFlow>
        </div>
      </div>
    </div>
  );
}
