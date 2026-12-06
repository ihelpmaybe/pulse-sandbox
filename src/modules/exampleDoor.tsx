import type { NodeProps } from "@xyflow/react";
import type { ShelfModuleRow } from "./registryTypes";

export function ExampleDoor({ data }: NodeProps) {
  const guideUrl = new URL("../../lab/desk/MODULE-SCAFFOLD.md", import.meta.url).href;
  return (
    <div className="react-flow__node-trade">
      <div className="title">{String(data.label)}</div>
      <div className="hint">Door · module authoring example</div>
      <a className="nodrag" href={guideUrl} target="_blank" rel="noreferrer">
        Open scaffold instructions
      </a>
    </div>
  );
}

export function exampleDoor(id: string, label: string): ShelfModuleRow {
  return {
    id, label, kind: "example-door", locked: false, canSign: false,
    group: "plan", subgroup: "reference", notes: "Module authoring guide",
    make: (position) => ({ id, type: "example-door", position, data: { label } }),
  };
}
