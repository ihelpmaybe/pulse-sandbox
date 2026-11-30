/**
 * Pulse tape — wide grid of main pairs. Line or candles, DexScreener on the open tile.
 */
import { useCallback } from "react";
import { Handle, Position, useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import type { TapeFrame } from "./lib/tapeFeed";
import type { TapeDraw } from "./ui/TapeChart";
import { TapeBoard } from "./ui/TapeBoard";

export type TapeNodeData = {
  label: string;
  draw: TapeDraw;
  frame: TapeFrame;
  openId: string | null;
};

export type TapeFlowNode = Node<TapeNodeData, "tape">;

export function TapeNode({ id, data }: NodeProps<TapeFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const draw = data.draw === "candle" ? "candle" : "line";
  const frame = data.frame === "day" ? "day" : "hour";

  const setDraw = useCallback(
    (next: TapeDraw) => updateNodeData(id, { draw: next }),
    [id, updateNodeData],
  );
  const setFrame = useCallback(
    (next: TapeFrame) => updateNodeData(id, { frame: next }),
    [id, updateNodeData],
  );
  const onOpen = useCallback(
    (coinId: string) =>
      updateNodeData(id, { openId: data.openId === coinId ? null : coinId }),
    [data.openId, id, updateNodeData],
  );

  return (
    <div className="react-flow__node-tape">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label}</div>
        <div className="tape-controls nodrag">
          <button type="button" className={draw === "line" ? "on" : ""} onClick={() => setDraw("line")}>
            Line
          </button>
          <button type="button" className={draw === "candle" ? "on" : ""} onClick={() => setDraw("candle")}>
            Candles
          </button>
          <button type="button" className={frame === "hour" ? "on" : ""} onClick={() => setFrame("hour")}>
            1H
          </button>
          <button type="button" className={frame === "day" ? "on" : ""} onClick={() => setFrame("day")}>
            1D
          </button>
        </div>
      </div>
      <TapeBoard draw={draw} frame={frame} openId={data.openId ?? null} onOpen={onOpen} />
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeTapeNode(position = { x: 80, y: 420 }): TapeFlowNode {
  return {
    id: "pulse-tape",
    type: "tape",
    position,
    data: { label: "Tape", draw: "candle", frame: "hour", openId: null },
    style: { width: 980 },
    deletable: true,
  };
}
