import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { LIBERTY_LEG_CHIPS } from "./chain/liberty";
import { feeFaceFromLegs } from "./fees/feeFace";
import {
  LIBERTY_MODULE,
  LIBERTY_ORIGIN,
  defaultLibertyNodeData,
  type LibertyNodeData,
} from "./modules/liberty";
import { FeeFaceBadge } from "./ui/FeeFaceBadge";
import { LibertyFeePanel } from "./ui/LibertyFeePanel";
import { LibertyQuotePanel } from "./ui/LibertyQuotePanel";

export type { LibertyNodeData } from "./modules/liberty";

export type LibertyFlowNode = Node<LibertyNodeData, "liberty">;

type Status = "checking" | "up" | "down";

export function LibertyNode({ data, id }: NodeProps<LibertyFlowNode>) {
  const origin = data.origin || LIBERTY_ORIGIN;
  const { updateNodeData } = useReactFlow();
  const [status, setStatus] = useState<Status>("checking");
  const feeFace = useMemo(
    () => feeFaceFromLegs(data.feePack?.legs),
    [data.feePack?.legs],
  );
  const activeSrc =
    data.preferredSrcChain ??
    (data.lastQuote?.direction !== "outbound"
      ? data.lastQuote?.srcChain
      : undefined) ??
    null;

  const recheck = useCallback(async () => {
    setStatus("checking");
    try {
      const r = await fetch("/bridge-probe?venue=liberty", { method: "GET" });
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

  const pickLeg = useCallback(
    (chainId: number) => {
      updateNodeData(id, { preferredSrcChain: chainId });
    },
    [id, updateNodeData],
  );

  const statusLabel =
    status === "checking"
      ? "checking…"
      : status === "up"
        ? `site · ${origin.replace(/^https:\/\//, "")}`
        : "site unreachable (or blocked)";

  return (
    <div
      className={`react-flow__node-bridge react-flow__node-liberty status-${status}`}
    >
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || LIBERTY_MODULE.label}</div>
        <FeeFaceBadge face={feeFace && `Plan · ${feeFace}`} title="Current planning fees" />
        <button type="button" className="nodrag" onClick={() => void recheck()}>
          Recheck
        </button>
      </div>
      <div className="meta">
        Request a USDC route estimate from Liberty Swap. Complete the bridge on its site.
      </div>
      <div
        className="liberty-leg-chips"
        title="Not separate bridges — legs of this product · click sets From-chain"
      >
        {LIBERTY_LEG_CHIPS.map((leg) => (
          <button
            key={leg.id}
            type="button"
            className={
              activeSrc === leg.id
                ? "liberty-chip liberty-chip-btn active nodrag"
                : "liberty-chip liberty-chip-btn nodrag"
            }
            title={`Set From-chain · ${leg.label}`}
            aria-pressed={activeSrc === leg.id}
            onClick={() => pickLeg(leg.id)}
          >
            {leg.label}
          </button>
        ))}
        <a
          className="liberty-chip liberty-chip-link nodrag"
          href="https://libertyswap.finance/cex-deposit"
          target="_blank"
          rel="noopener noreferrer"
        >
          CEX Deposit
        </a>
      </div>
      <div className={`status status-${status}`}>{statusLabel}</div>
      <LibertyQuotePanel nodeId={id} data={data} />
      <button type="button" className="nodrag primary" onClick={open}>
        Open Liberty Swap
      </button>
      <details className="nodrag">
        <summary>Planning fees</summary>
        <LibertyFeePanel nodeId={id} data={data} />
      </details>
      <div className="hint">{data.law || LIBERTY_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeLibertyNode(
  position = { x: 40, y: 640 },
): LibertyFlowNode {
  return {
    id: LIBERTY_MODULE.id,
    type: LIBERTY_MODULE.type,
    position,
    data: defaultLibertyNodeData(),
    deletable: true,
  };
}
