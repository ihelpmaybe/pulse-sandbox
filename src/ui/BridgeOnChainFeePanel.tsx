import { useCallback, useEffect, useRef, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { useDesk } from "../desk/DeskContext";
import {
  feeMapPlanningTokenFromNodes,
  type FeeMapPlanningToken,
} from "../desk/feeMapNodeRead";
import {
  formatFeePct,
  readOmnibridgeFees,
  type OmnibridgeFeeReadOk,
} from "../chain/omnibridgeFees";
import {
  OFFICIAL_BRIDGE_DIRECTION_LABELS,
  patchBridgeFeePack,
  resolveOfficialBridgeFeePack,
  type OfficialBridgeDirection,
  type OfficialBridgeFeePackMap,
} from "../fees/bridgePacks";
import type { BridgeFlowNode, BridgeNodeData } from "../BridgeNode";
import { publishOnChainReality } from "../modules/reality";
import { useQuoteGate } from "./useQuoteGate";
import { LabRpcChainWarn } from "./LabRpcChainWarn";

type Props = {
  nodeId: string;
  data: BridgeNodeData;
};

type ReadState =
  | { phase: "idle" }
  | { phase: "busy" }
  | { phase: "ok"; read: OmnibridgeFeeReadOk; at: number }
  | { phase: "err"; error: string };

function protocolBpsForToken(
  dir: OfficialBridgeDirection,
  token: FeeMapPlanningToken,
  read: OmnibridgeFeeReadOk,
): number {
  if (dir === "eth-to-pulse") {
    if (token === "HEX") return read.hexForeignToHomeBps;
    if (token === "USDC") return read.usdcForeignToHomeBps;
    return read.foreignToHomeBps;
  }
  if (token === "HEX") return read.hexHomeToForeignBps;
  if (token === "USDC") return read.usdcHomeToForeignBps;
  return read.homeToForeignBps;
}

function tokenFeeLabel(token: FeeMapPlanningToken): string {
  if (token === "HEX") return "HEX getFee slot";
  if (token === "USDC") return "USDC getFee slot";
  return "default token (0x0)";
}

function stampPacks(
  data: BridgeNodeData,
  read: OmnibridgeFeeReadOk,
  planningToken: FeeMapPlanningToken,
): {
  officialFeePacks: OfficialBridgeFeePackMap;
  bridgeDirection: OfficialBridgeDirection;
  feePack: ReturnType<typeof resolveOfficialBridgeFeePack>;
} {
  const direction: OfficialBridgeDirection =
    data.bridgeDirection ?? "eth-to-pulse";
  const base = data.officialFeePacks ?? {};

  const stampDir = (dir: OfficialBridgeDirection) => {
    const pack = resolveOfficialBridgeFeePack(dir, base, dir === direction ? data.feePack : undefined);
    const legId =
      dir === "eth-to-pulse" ? "official-in-protocol" : "official-out-protocol";
    const feeType =
      dir === "eth-to-pulse" ? "foreignToHomeFee (in)" : "homeToForeignFee (out)";
    const bps = protocolBpsForToken(dir, planningToken, read);
    const tok = tokenFeeLabel(planningToken);
    const feeWei =
      dir === "eth-to-pulse"
        ? planningToken === "HEX"
          ? read.hexForeignToHomeWei
          : planningToken === "USDC"
            ? read.usdcForeignToHomeWei
            : read.foreignToHomeWei
        : planningToken === "HEX"
          ? read.hexHomeToForeignWei
          : planningToken === "USDC"
            ? read.usdcHomeToForeignWei
            : read.homeToForeignWei;
    return {
      ...patchBridgeFeePack(pack, legId, {
        bps,
        note: `on-chain getFee ${feeType} · ${tok} → ${formatFeePct(feeWei)}`,
        source: "quote",
      }),
      claimGrade: "verified" as const,
    };
  };

  const officialFeePacks: OfficialBridgeFeePackMap = {
    ...base,
    "eth-to-pulse": stampDir("eth-to-pulse"),
    "pulse-to-eth": stampDir("pulse-to-eth"),
  };

  return {
    officialFeePacks,
    bridgeDirection: direction,
    feePack: officialFeePacks[direction]!,
  };
}

export function BridgeOnChainFeePanel({ nodeId, data }: Props) {
  const { rpcUrl } = useDesk();
  const { updateNodeData, getNodes } = useReactFlow<BridgeFlowNode>();
  const quoteWaitSec = useQuoteGate("omnibridge");
  const [state, setState] = useState<ReadState>({ phase: "idle" });

  const activeRun = useRef<{ seq: number; alive: boolean }>({
    seq: 0,
    alive: true,
  });
  useEffect(() => {
    const token = { seq: 0, alive: true };
    activeRun.current = token;
    setState({ phase: "idle" });
    return () => {
      token.alive = false;
    };
  }, [nodeId, rpcUrl]);

  const planningToken = feeMapPlanningTokenFromNodes(getNodes());

  const run = useCallback(async () => {
    const token = activeRun.current;
    const sequence = ++token.seq;
    setState({ phase: "busy" });
    try {
      const planning = feeMapPlanningTokenFromNodes(getNodes());
      const read = await readOmnibridgeFees(rpcUrl);
      if (!token.alive || sequence !== token.seq) return;
      if (!read.ok) {
        publishOnChainReality("pulse-bridge", false);
        setState({ phase: "err", error: read.error });
        return;
      }
      publishOnChainReality("pulse-bridge", true);
      const at = Date.now();
      updateNodeData(nodeId, (node) => ({
        ...stampPacks(node.data, read, planning),
        lastOnChainFee: {
          foreignToHomeBps: read.foreignToHomeBps,
          homeToForeignBps: read.homeToForeignBps,
          at,
        },
      }));
      setState({ phase: "ok", read, at });
    } catch (e) {
      if (!token.alive || sequence !== token.seq) return;
      publishOnChainReality("pulse-bridge", false);
      setState({
        phase: "err",
        error: e instanceof Error ? e.message : "Fee read failed",
      });
    }
  }, [getNodes, nodeId, rpcUrl, updateNodeData]);

  const direction: OfficialBridgeDirection =
    data.bridgeDirection ?? "eth-to-pulse";
  const dirShort =
    direction === "eth-to-pulse" ? "ETH→Pulse" : "Pulse→ETH";

  const activeBps =
    state.phase === "ok"
      ? protocolBpsForToken(direction, planningToken, state.read)
      : null;

  const faceLine1 =
    state.phase === "ok" && activeBps != null
      ? `${dirShort} · ${activeBps} bps · ${planningToken}`
      : `${dirShort} · ${planningToken}`;

  const faceLine2 =
    state.phase === "ok"
      ? `getFee read \u00b7 ${new Date(state.at).toLocaleTimeString()}`
      : state.phase === "busy"
        ? "reading getFee (in/out)…"
        : state.phase === "err"
          ? `rpc: ${state.error}`
          : "Awaiting fee read";

  const faceTitle =
    state.phase === "ok"
      ? [
          `OmnibridgeFeeManager getFee`,
          `foreignToHome (in) ${state.read.foreignToHomeBps} bps`,
          `homeToForeign (out) ${state.read.homeToForeignBps} bps`,
          `active ${OFFICIAL_BRIDGE_DIRECTION_LABELS[direction]} · ${tokenFeeLabel(planningToken)}`,
          `USDC out ${state.read.usdcHomeToForeignBps} bps · HEX out ${state.read.hexHomeToForeignBps} bps`,
        ].join(" · ")
      : `Omnibridge getFee · ${OFFICIAL_BRIDGE_DIRECTION_LABELS[direction]} · Fee Map ${planningToken}`;

  return (
    <div className="onchain-fee nodrag">
      <LabRpcChainWarn />
      <div className="door-fee-face">
        <span className="door-fee-title door-fee-title-stack" title={faceTitle}>
          <span>On-chain · {faceLine1}</span>
          <span className="door-fee-face-sub">{faceLine2}</span>
        </span>
        <button
          type="button"
          className="nodrag"
          disabled={quoteWaitSec > 0 || state.phase === "busy"}
          onClick={() => void run()}
          title={
            quoteWaitSec > 0
              ? `gateQuote cool-down · ${quoteWaitSec}s`
              : undefined
          }
        >
          {quoteWaitSec > 0 ? `wait ${quoteWaitSec}s` : state.phase === "idle" ? "Read fees" : "Recheck"}
        </button>
      </div>
    </div>
  );
}
