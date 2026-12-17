import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Handle,
  Position,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import {
  DEFAULT_BRIDGE_VENUE,
  PULSE_BRIDGE,
} from "./modules/bridge";
import type {
  BridgeFeePack,
  OfficialBridgeDirection,
  OfficialBridgeFeePackMap,
} from "./fees/bridgePacks";
import { defaultOfficialBridgeFeePack } from "./fees/bridgePacks";
import { feeFaceFromLegs } from "./fees/feeFace";
import {
  realityForModule,
  subscribeReality,
  type RealityGrade,
} from "./modules/reality";
import { BridgeFeePanel } from "./ui/BridgeFeePanel";
import { BridgeOnChainFeePanel } from "./ui/BridgeOnChainFeePanel";
import { FeeFaceBadge } from "./ui/FeeFaceBadge";
import { ENTRY_KRAKEN } from "./modules/entries";
import { ONRAMP_COINBASE_ORIGIN, ONRAMP_MODULE } from "./modules/onramp";
import { OmniBridgeClearSignPanel } from "./ui/OmniBridgeClearSignPanel";

export type BridgeLastOnChainFee = {
  foreignToHomeBps: number;
  homeToForeignBps: number;
  at: number;
};

export type BridgeNodeData = {
  label: string;
  law: string;
  venueId: "official";
  /** Active direction fee pack (persisted) */
  feePack?: BridgeFeePack;
  bridgeDirection?: OfficialBridgeDirection;
  /** Overrides per inbound/outbound */
  officialFeePacks?: OfficialBridgeFeePackMap;
  lastOnChainFee?: BridgeLastOnChainFee | null;
};

export type BridgeFlowNode = Node<BridgeNodeData, "bridge">;

type Status = "checking" | "up" | "down";

const PROBE_TIMEOUT_MS = 12_000;

export function BridgeNode({ data, id }: NodeProps<BridgeFlowNode>) {
  const venue = DEFAULT_BRIDGE_VENUE;
  const [status, setStatus] = useState<Status>("checking");
  const [grade, setGrade] = useState<RealityGrade>(() =>
    realityForModule("pulse-bridge"),
  );
  const probeAbortRef = useRef<AbortController | null>(null);
  const probeReqRef = useRef(0);
  const feeFace = useMemo(() => {
    if (data.lastOnChainFee) {
      const dir = data.bridgeDirection ?? "eth-to-pulse";
      const bps =
        dir === "pulse-to-eth"
          ? data.lastOnChainFee.homeToForeignBps
          : data.lastOnChainFee.foreignToHomeBps;
      if (Number.isFinite(bps)) {
        return `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 2)}% · last default fee`;
      }
    }
    const pack = feeFaceFromLegs(data.feePack?.legs);
    /* Missing fee is unknown, never a fake 0. */
    return pack ?? "fee unknown";
  }, [data.bridgeDirection, data.feePack?.legs, data.lastOnChainFee]);

  useEffect(
    () => subscribeReality(() => setGrade(realityForModule("pulse-bridge"))),
    [],
  );

  const recheck = useCallback(async () => {
    probeAbortRef.current?.abort();
    const controller = new AbortController();
    probeAbortRef.current = controller;
    const req = ++probeReqRef.current;
    setStatus("checking");
    const timeoutId = window.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
    try {
      const r = await fetch(
        `/bridge-probe?venue=${encodeURIComponent(venue.id)}`,
        { method: "GET", signal: controller.signal },
      );
      if (controller.signal.aborted || req !== probeReqRef.current) return;
      setStatus(r.ok ? "up" : "down");
    } catch {
      if (req !== probeReqRef.current) return;
      setStatus("down");
    } finally {
      window.clearTimeout(timeoutId);
      if (probeAbortRef.current === controller) {
        probeAbortRef.current = null;
      }
    }
  }, [venue.id]);

  useEffect(() => {
    void recheck();
    return () => {
      probeReqRef.current += 1;
      probeAbortRef.current?.abort();
      probeAbortRef.current = null;
    };
  }, [recheck]);

  const open = useCallback(() => {
    window.open(venue.origin, "_blank", "noopener,noreferrer");
  }, [venue.origin]);

  const statusLabel =
    status === "checking"
      ? "checking…"
      : status === "up"
        ? `reachable · ${venue.origin.replace(/^https:\/\//, "")}`
        : "site unreachable (or blocked)";

  return (
    <div className={`react-flow__node-bridge status-${status}`}>
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label}</div>
        <FeeFaceBadge face={feeFace} title={data.lastOnChainFee && Number.isFinite(data.lastOnChainFee.at)
          ? `Default token fee read ${new Date(data.lastOnChainFee.at).toLocaleString()}`
          : "OmniBridge planning fee pack"} />
        <button type="button" className="nodrag" disabled={status === "checking"} onClick={() => void recheck()}>
          Recheck
        </button>
      </div>
      <div className="meta">
        {grade === "live"
          ? "live · getFee eth_call ok"
          : `${venue.role} · HTTP reachable ≠ shelf live`}
      </div>
      <div className={`status status-${status}`} role="status">
        {statusLabel}
        {grade === "live" ? " · shelf live" : " · shelf door"}
      </div>
      <button type="button" className="nodrag primary" onClick={open}>
        Open {venue.label}
      </button>
      <BridgeOnChainFeePanel nodeId={id} data={data} />
      <BridgeFeePanel nodeId={id} data={data} />
      {data.bridgeDirection === "pulse-to-eth" && (
        <details className="nodrag">
          <summary>Exit via Ethereum</summary>
          <p>Bridge eligible assets to your Ethereum wallet. Once claimed, check
            that your exchange accepts the exact token on Ethereum.</p>
          <div>
            Exchange doors ·{" "}
            <a href={ONRAMP_COINBASE_ORIGIN} target="_blank" rel="noopener noreferrer">{ONRAMP_MODULE.label}</a>
            {" · "}
            <a href={ENTRY_KRAKEN.origin} target="_blank" rel="noopener noreferrer">{ENTRY_KRAKEN.venueLabel}</a>
          </div>
        </details>
      )}
      <OmniBridgeClearSignPanel
        key={data.bridgeDirection ?? "eth-to-pulse"}
        direction={data.bridgeDirection ?? "eth-to-pulse"}
        feeFace={feeFace}
      />
      <div className="hint">{data.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeBridgeNode(position = { x: 280, y: 420 }): BridgeFlowNode {
  const inbound = defaultOfficialBridgeFeePack("eth-to-pulse");
  const outbound = defaultOfficialBridgeFeePack("pulse-to-eth");
  return {
    id: "pulse-bridge",
    type: "bridge",
    position,
    data: {
      label: PULSE_BRIDGE.label,
      law: PULSE_BRIDGE.law,
      venueId: "official",
      bridgeDirection: "eth-to-pulse",
      feePack: inbound,
      officialFeePacks: {
        "eth-to-pulse": inbound,
        "pulse-to-eth": outbound,
      },
    },
    deletable: false,
  };
}
