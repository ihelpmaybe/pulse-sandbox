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
import { DeskSignerMenu } from "./DeskSignerMenu";
import { RpcCorner } from "./RpcCorner";
import { DeskUpdateChip } from "./DeskUpdateChip";
import { isPublicDemoHost } from "../lib/deskNav";
import { ResearchAiOfflineBanner } from "./ResearchAiOfflineBanner";
import {
  DESK_MIN_ZOOM,
  deskDefaultEdgeOptions,
} from "../desk/deskEdgeDefaults";

const nodeTypes = deskNodeTypes;

type DeskAppShellProps = DeskCanvasApi;

const viewportKey = "pulse-sandbox-desk-viewport";

function loadViewport(): Viewport | undefined {
  try {
    if (!localStorage.getItem(DESK_STORAGE_KEY)) return;
    const v = JSON.parse(localStorage.getItem(viewportKey) ?? "null");
    if (v && Number.isFinite(v.x) && Number.isFinite(v.y) &&
        Number.isFinite(v.zoom) && v.zoom >= DESK_MIN_ZOOM && v.zoom <= 2) {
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
    onZoomChange,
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
    exportDeskWalk,
    openImport,
    onImportFile,
    importInputRef,
    onNodesDelete,
  } = props;

  const publicDemo = isPublicDemoHost();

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
            <DeskUpdateChip />
          </div>
          <DeskSignerMenu />
          <div className="spacer" />
          <RpcCorner />
          <button
            type="button"
            className="topbar-modules-btn"
            aria-expanded={shelfOpen}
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
          <ResearchAiOfflineBanner />
          <DeskStrip nodes={nodes} saveFlash={saveFlash} />
        </div>
        <p className="desk-phone-hint">
          Use a desktop to arrange cards and connect them with arrows.
        </p>
      </header>
      <main className="workspace">
        {shelfOpen ? (
          <ModuleShelf
            onMap={onMap}
            onAdd={addModule}
            onRemove={removeModule}
            onSaveDeskAsWalk={exportDeskWalk}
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
            onlyRenderVisibleElements
            onInit={(inst) => {
              setRf(inst);
              onZoomChange(initialViewport?.zoom ?? inst.getZoom());
            }}
            onMove={(_e, viewport) => onZoomChange(viewport.zoom)}
            onMoveEnd={(_event, viewport) => {
              if (
                Number.isFinite(viewport.x) &&
                Number.isFinite(viewport.y) &&
                Number.isFinite(viewport.zoom)
              ) {
                try { localStorage.setItem(viewportKey, JSON.stringify(viewport)); } catch { /* Private mode. */ }
              }
            }}
            defaultViewport={initialViewport}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={deskDefaultEdgeOptions}
            minZoom={DESK_MIN_ZOOM}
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
      </main>
    </div>
  );
}
