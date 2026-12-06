import { useCallback, useEffect, useState } from "react";
import {
  Handle,
  Position,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import {
  DEFAULT_PORTFOLIO_VENUE,
  PULSE_PORTFOLIO,
  portfolioOpenUrl,
} from "./modules/portfolio";
import { useDesk } from "./desk/DeskContext";
import { PortfolioBagPanel } from "./ui/PortfolioBagPanel";
import { PortfolioHexStakes } from "./ui/PortfolioHexStakes";

export type PortfolioNodeData = {
  label: string;
  law: string;
  /** Kept for persist compat — bag face is always Ours. */
  venueId: string;
};

export type PortfolioFlowNode = Node<PortfolioNodeData, "portfolio">;

type Status = "checking" | "up" | "down";

/**
 * Desk portfolio = your bag via Ours (pulse-portfolio).
 * Peer faces stay under Open in… — not a forced product pick.
 */
export function PortfolioNode({ data }: NodeProps<PortfolioFlowNode>) {
  const { address, rpcUrl } = useDesk();
  const [status, setStatus] = useState<Status>("checking");
  const [probeMeta, setProbeMeta] = useState<string | null>(null);

  const recheck = useCallback(async () => {
    setStatus("checking");
    setProbeMeta(null);
    try {
      const r = await fetch(`/portfolio-probe?venue=ours`, { method: "GET" });
      if (r.ok) {
        setStatus("up");
        setProbeMeta(`:3131 · HTTP ${r.status}`);
        return;
      }
      setStatus("down");
      const raw = (await r.text()).trim();
      try {
        const j = JSON.parse(raw) as { error?: string };
        setProbeMeta(j.error ?? `HTTP ${r.status}`);
      } catch {
        setProbeMeta(raw ? raw.slice(0, 80) : `HTTP ${r.status}`);
      }
    } catch (e) {
      setStatus("down");
      setProbeMeta(e instanceof Error ? e.message : "unreachable");
    }
  }, []);

  useEffect(() => {
    void recheck();
  }, [recheck]);

  const openOurs = useCallback(() => {
    window.open(
      portfolioOpenUrl(DEFAULT_PORTFOLIO_VENUE, address),
      "_blank",
      "noopener,noreferrer",
    );
  }, [address]);

  const oursUp = status === "up";

  return (
    <div
      className={`react-flow__node-portfolio status-${status}${oursUp ? " local-up" : ""}`}
    >
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || "My bag"}</div>
        <button type="button" className="nodrag" onClick={() => void recheck()}>
          Recheck
        </button>
      </div>
      <div className="meta">
        Your holdings · set an address in the top signer bar
      </div>
      <div className={`status status-${status}`}>
        {status === "checking"
          ? "checking full scanner…"
          : oursUp
            ? "Full scanner up · deep bag ready"
            : "Basic bag OK · full scanner optional"}
      </div>
      {probeMeta && status !== "checking" ? (
        <div className="hint">{probeMeta}</div>
      ) : null}
      <PortfolioBagPanel key={address?.toLowerCase() ?? ""} address={address} oursUp={oursUp} rpcUrl={rpcUrl} />
      <PortfolioHexStakes rpcUrl={rpcUrl} address={address} />
      <button type="button" className="nodrag" onClick={openOurs}>
        Open full scanner (optional)
      </button>
      <div className="hint">{data.law || PULSE_PORTFOLIO.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makePortfolioNode(
  position = { x: 820, y: -160 },
): PortfolioFlowNode {
  return {
    id: "pulse-portfolio",
    type: "portfolio",
    position,
    data: {
      label: "My bag",
      law: PULSE_PORTFOLIO.law,
      venueId: DEFAULT_PORTFOLIO_VENUE.id,
    },
    deletable: false,
  };
}
