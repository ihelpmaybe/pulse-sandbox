import "@xyflow/react/dist/style.css";
import { useDeskCanvas } from "./desk/useDeskCanvas";
import { DeskAppShell } from "./ui/DeskAppShell";

export default function App() {
  const desk = useDeskCanvas();
  return <DeskAppShell {...desk} />;
}