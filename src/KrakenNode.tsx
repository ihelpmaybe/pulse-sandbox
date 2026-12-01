import { useCallback, useEffect, useMemo, useState } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { feeFaceFromLegs } from "./fees/feeFace";
import {
  KRAKEN_MODULE,
  KRAKEN_ORIGIN,
  defaultKrakenNodeData,
  type KrakenNodeData,
} from "./modules/kraken";
import { DoorPackOnlyHint } from "./ui/DoorPackOnlyHint";
import { FeeFaceBadge } from "./ui/FeeFaceBadge";
import { KrakenFeePanel } from "./ui/KrakenFeePanel";

export type { KrakenNodeData } from "./modules/kraken";

export type KrakenFlowNode = Node<KrakenNodeData, "kraken">;

type Status = "checking" | "up" | "down";

export function KrakenNode({ data, id }: NodeProps<KrakenFlowNode>) {
  const origin = data.origin || KRAKEN_ORIGIN;
  const [status, setStatus] = useState<Status>("checking");
  const feeFace = useMemo(
    () => feeFaceFromLegs(data.feeHop?.legs),
    [data.feeHop?.legs],
  );

  const recheck = useCallback(async () => {
    setStatus("checking");
    try {
      const r = await fetch("/bridge-probe?venue=kraken", { method: "GET" });
      setStatus(r.ok ? "up" : "down");
    } catch {
      setStatus("down");
    }
  }, []);

  useEffect(() => {
    void recheck();
  }, [recheck]);

  const open = useCallback(() => {
    window.open(origin, "_blank", "noopener,noreferrer");
  }, [origin]);

  const statusLabel =
    status === "checking"
      ? "checking…"
      : status === "up"
        ? `reachable · ${origin.replace(/^https:\/\//, "")}`
        : "site unreachable (or blocked)";

  return (
    <div
      className={`react-flow__node-trade venue-onramp react-flow__node-kraken status-${status}`}
    >
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || KRAKEN_MODULE.label}</div>
        <FeeFaceBadge face={feeFace} title="Kraken fee pack (guessed)" />
        <button type="button" className="nodrag" onClick={() => void recheck()}>
          Recheck
        </button>
      </div>
      <div className="meta">
        door · Kraken · opens the site · no fake quote · fiat → ETH → bridge
      </div>
      <div className={`status status-${status}`}>{statusLabel}</div>
      <KrakenFeePanel nodeId={id} data={data} />
      <DoorPackOnlyHint reason="CEX · no in-module quote" />
      <div className="hint">{data.law || KRAKEN_MODULE.law}</div>
      <button type="button" className="nodrag primary" onClick={open}>
        Open Kraken
      </button>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeKrakenNode(position = { x: 40, y: 880 }): KrakenFlowNode {
  return {
    id: KRAKEN_MODULE.id,
    type: KRAKEN_MODULE.type,
    position,
    data: defaultKrakenNodeData(),
    deletable: true,
  };
}