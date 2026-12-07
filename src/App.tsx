import "@xyflow/react/dist/style.css";
import { useDeskCanvas } from "./desk/useDeskCanvas";
import { DeskAppShell } from "./ui/DeskAppShell";
import { EntryBreakFirstRunStrip } from "./ui/EntryBreakFirstRunStrip";
import { DeskModuleSnapshot } from "./desk/DeskModuleSnapshot";
import { MODULE_REGISTRY } from "./modules/registry";

const snapshotRegistry = new Map(MODULE_REGISTRY.map(module => [module.id, module]));

export default function App() {
  const desk = useDeskCanvas();
  return <>
    <DeskModuleSnapshot nodes={desk.nodes} registry={snapshotRegistry} />
    <DeskAppShell {...desk} />
    <EntryBreakFirstRunStrip
      nodes={desk.nodes}
      onFocusModules={desk.onStripFocusModules}
    />
  </>;
}
