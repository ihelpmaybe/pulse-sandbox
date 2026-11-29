/**
 * Treasure bag on the desk — from / to wallet for wallet→wallet map.
 */
import { useCallback } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import {
  TREASURE_FROM_ID,
  TREASURE_FROM_MODULE,
  TREASURE_TO_ID,
  TREASURE_TO_MODULE,
  defaultTreasureNodeData,
  type TreasureNodeData,
  type TreasureRole,
} from "./modules/treasure";
import { TreasureChestIcon } from "./ui/TreasureChestIcon";

export type { TreasureNodeData };
export type TreasureFlowNode = Node<TreasureNodeData, "treasure">;

function shortAddr(raw: string): string {
  const s = raw.trim();
  if (s.length < 12) return s || "—";
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}

export function TreasureNode({ data, id }: NodeProps<TreasureFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const role = data.role === "to" ? "to" : "from";
  const face = role === "from" ? "Sending" : "Receiving";
  const law =
    data.law ||
    (role === "from" ? TREASURE_FROM_MODULE.law : TREASURE_TO_MODULE.law);

  const onAddress = useCallback(
    (v: string) => updateNodeData(id, { address: v }),
    [id, updateNodeData],
  );
  const onNote = useCallback(
    (v: string) => updateNodeData(id, { note: v }),
    [id, updateNodeData],
  );

  return (
    <div className={`react-flow__node-treasure role-${role}`}>
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <TreasureChestIcon className="treasure-icon" />
        <div className="title">{data.label || "Treasure"}</div>
        <span className="hint treasure-role">{face}</span>
      </div>
      <div className="meta truncate" title={data.address || undefined}>
        {shortAddr(data.address || "")}
      </div>
      <label className="treasure-field nodrag">
        <span className="net-rpc-label">Address</span>
        <input
          className="nodrag nowheel"
          type="text"
          spellCheck={false}
          placeholder="0x…"
          value={data.address || ""}
          onChange={(e) => onAddress(e.target.value)}
          aria-label={`${face} wallet address`}
        />
      </label>
      <label className="treasure-field nodrag">
        <span className="net-rpc-label">Note</span>
        <input
          className="nodrag nowheel"
          type="text"
          placeholder={role === "from" ? "my bag" : "friend / cold"}
          value={data.note || ""}
          onChange={(e) => onNote(e.target.value)}
          aria-label="Treasure note"
        />
      </label>
      <div className="hint">{law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

function makeTreasure(
  role: TreasureRole,
  position: { x: number; y: number },
): TreasureFlowNode {
  const id = role === "from" ? TREASURE_FROM_ID : TREASURE_TO_ID;
  return {
    id,
    type: "treasure",
    position,
    data: defaultTreasureNodeData(role),
    deletable: true,
  };
}

export function makeTreasureFromNode(
  position = { x: 400, y: 520 },
): TreasureFlowNode {
  return makeTreasure("from", position);
}

export function makeTreasureToNode(
  position = { x: 1100, y: 520 },
): TreasureFlowNode {
  return makeTreasure("to", position);
}
