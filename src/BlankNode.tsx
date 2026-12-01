import { useEffect, useRef, useState } from "react";
import { Handle, Position, useReactFlow, type NodeProps } from "@xyflow/react";

export type BlankNodeData = {
  label: string;
};

export function BlankNode({ id, data }: NodeProps) {
  const { deleteElements, updateNodeData } = useReactFlow();
  const label =
    data && typeof data === "object" && "label" in data
      ? String((data as BlankNodeData).label)
      : "Blank";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(label);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) setDraft(label);
  }, [editing, label]);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const commit = () => {
    const next = draft.trim() || label;
    updateNodeData(id, { label: next });
    setEditing(false);
  };

  return (
    <div className="react-flow__node-blank">
      <Handle type="target" position={Position.Left} />
      <div className="blank-head">
        {editing ? (
          <input
            ref={inputRef}
            className="blank-rename nodrag nopan"
            value={draft}
            aria-label="Rename blank node"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commit();
              } else if (e.key === "Escape") {
                e.preventDefault();
                setDraft(label);
                setEditing(false);
              }
            }}
          />
        ) : (
          <div
            className="title"
            title="Double-click to rename"
            onDoubleClick={(e) => {
              e.stopPropagation();
              setDraft(label);
              setEditing(true);
            }}
          >
            {label}
          </div>
        )}
        <button
          type="button"
          className="blank-del nodrag"
          title="Remove blank (Delete key also works)"
          aria-label="Remove blank node"
          onClick={() => deleteElements({ nodes: [{ id }] })}
        >
          ×
        </button>
      </div>
      <div className="hint">empty · del · dbl-click rename</div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
