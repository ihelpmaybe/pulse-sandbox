/**
 * Desk tile — PCS-shaped Pulse crypto bubbles.
 */
import { useCallback } from "react";
import { Handle, Position, useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import {
  BUBBLES_MODULE,
  defaultBubblesNodeData,
  type BubblesMetric,
  type BubblesNodeData,
} from "./modules/bubbles";
import { BubblesBoard } from "./ui/BubblesBoard";

export type BubblesFlowNode = Node<BubblesNodeData, "bubbles">;

const METRICS: { id: BubblesMetric; label: string }[] = [
  { id: "market_cap", label: "Market Cap" },
  { id: "change_24h", label: "24h change" },
  { id: "volume", label: "Volume" },
];

function normMetric(m: BubblesMetric | undefined): BubblesMetric {
  if (m === "change_24h" || m === "volume" || m === "market_cap") return m;
  return "market_cap";
}

export function BubblesNode({ id, data }: NodeProps<BubblesFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const metric = normMetric(data.metric);

  const setMetric = useCallback(
    (next: BubblesMetric) => updateNodeData(id, { metric: next }),
    [id, updateNodeData],
  );

  return (
    <div className="react-flow__node-bubbles">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || BUBBLES_MODULE.label}</div>
        <div className="bubbles-range nodrag" role="group" aria-label="Size bubbles by">
          {METRICS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={metric === m.id ? "on" : ""}
              aria-pressed={metric === m.id}
              onClick={() => setMetric(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
      <BubblesBoard metric={metric} showControls={false} height={560} max={50} />
      {metric === "market_cap" && (
        <div className="hint">Missing market caps fall back to fully diluted valuation, then liquidity, then volume.</div>
      )}
      <div className="hint">{data.law || BUBBLES_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeBubblesNode(
  position = { x: 80, y: 560 },
): BubblesFlowNode {
  return {
    id: BUBBLES_MODULE.id,
    type: "bubbles",
    position,
    data: defaultBubblesNodeData(),
    style: { width: 980 },
    deletable: true,
  };
}
