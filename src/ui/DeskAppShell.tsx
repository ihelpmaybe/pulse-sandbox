import { useCallback, useState } from "react";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
} from "@xyflow/react";
import { DeskStrip } from "../desk/DeskStrip";
import { LabAddressBar } from "../desk/LabAddressBar";
import { deskNodeTypes } from "../desk/nodeTypes";
import { minimapNodeColor } from "../desk/minimapReality";
import type { DeskCanvasApi } from "../desk/useDeskCanvas";
import { ModuleShelf } from "../ModuleShelf";
import { DeskChromeMenu } from "./DeskChromeMenu";
import { DeskDonateChip } from "./DeskDonateChip";
import { DeskFirstRun, DeskHowButton } from "./DeskFirstRun";
import { DeskUpdateChip } from "./DeskUpdateChip";
import { TxHistoryBar } from "./TxHistoryBar";

const nodeTypes = deskNodeTypes;

type DeskAppShellProps = DeskCanvasApi;

export function DeskAppShell(props: DeskAppShellProps) {
  const {
    nodes,
    onNodesChange,
    flowEdges,
    onEdgesChange,
    onConnect,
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
    ensureLocked,
    stampCexWalk,
    saveDesk,
    loadDesk,
    exportDesk,
    openImport,
    onImportFile,
    importInputRef,
    onStripAddModules,
    onStripRemoveModules,
    onStripFocusModules,
    onNodesDelete,
  } = props;

  const [howForce, setHowForce] = useState(false);
  const onHow = useCallback(() => setHowForce(true), []);
  const onHowConsumed = useCallback(() => setHowForce(false), []);

  return (
    <div className={`app${shelfOpen ? " with-shelf" : ""}`}>
      <DeskFirstRun
        onCoinbasePath={stampCexWalk}
        onStarterDesk={ensureLocked}
        forceOpen={howForce}
        onForceOpenConsumed={onHowConsumed}
      />
      <header className="topbar">
        <h1>Pulse Sandbox</h1>
        <DeskHowButton onOpen={onHow} />
        <DeskDonateChip />
        <DeskUpdateChip />
        <DeskStrip
          nodes={nodes}
          saveFlash={saveFlash}
          onAddModules={onStripAddModules}
          onRemoveModules={onStripRemoveModules}
          onFocusModules={onStripFocusModules}
        />
        <LabAddressBar />
        <TxHistoryBar />
        <div className="spacer" />
        <button type="button" onClick={() => setShelfOpen((v) => !v)}>
          {shelfOpen ? "Hide modules" : "Modules"}
        </button>
        <button
          type="button"
          onClick={stampCexWalk}
          title="Start here if you buy on Coinbase/Kraken: exchange → Ethereum → bridge → Pulse. Already on Pulse? use Starter desk."
        >
          Coinbase path
        </button>
        <button
          type="button"
          onClick={ensureLocked}
          title="Puts starter boards on the desk: swaps, bag, stats, HEX, Trezor. Not a wallet seed phrase."
        >
          Starter desk
        </button>
        <button
          type="button"
          onClick={tidyDesk}
          title="Line up modules: entry → bridge → DEX → LP/tools (not a pile)"
        >
          Tidy desk
        </button>
        <button
          type="button"
          onClick={unlockCards}
          title="Deselect all cards — if drag moves everything, they were multi-selected"
        >
          Unlock cards
        </button>
        <button
          type="button"
          onClick={addBlank}
          title="Add an empty sticky note node — does not clear the desk"
        >
          Add blank
        </button>
        <button
          type="button"
          onClick={resetDesk}
          title="Wipe modules/doors — network only (then Starter desk for the first boards)"
        >
          Reset desk
        </button>
        <button type="button" onClick={loadDesk}>
          Load desk
        </button>
        <DeskChromeMenu
          onSave={saveDesk}
          onExport={exportDesk}
          onOpenImport={openImport}
          importInputRef={importInputRef}
          onImportFile={onImportFile}
        />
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
            onInit={(inst) => {
              setRf(inst);
              setZoom(inst.getZoom());
            }}
            onMove={(_e, viewport) => setZoom(viewport.zoom)}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={{
              type: "smoothstep",
              animated: false,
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
            fitView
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