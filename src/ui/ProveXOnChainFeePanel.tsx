import { useCallback, useEffect, useRef, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { useDesk } from "../desk/DeskContext";
import {
  readProveXProtocolFee,
  type ProveXFeeReadOk,
} from "../chain/provexFees";
import {
  PROVEX_MODULE,
  patchProveXFeePack,
  type ProveXNodeData,
} from "../modules/provex";
import {
  isOnChainLive,
  publishOnChainReality,
  realityBadgeTitle,
} from "../modules/reality";
import { useQuoteGate } from "./useQuoteGate";
import { LabRpcChainWarn } from "./LabRpcChainWarn";

type Props = {
  nodeId: string;
  data: ProveXNodeData;
};

type ReadState =
  | { phase: "idle" }
  | { phase: "busy" }
  | { phase: "ok"; read: ProveXFeeReadOk; at: number }
  | { phase: "err"; error: string };

/**
 * One-shot / manual eth_call — do NOT re-run when feePack patches (that
 * recreated `run` → useEffect loop → permanent gateQuote thrash).
 */
export function ProveXOnChainFeePanel({ nodeId, data }: Props) {
  const { rpcUrl } = useDesk();
  const { updateNodeData } = useReactFlow();
  const quoteWaitSec = useQuoteGate("provex");
  const [state, setState] = useState<ReadState>({ phase: "idle" });
  const feePackRef = useRef(data.feePack);
  feePackRef.current = data.feePack;

  const run = useCallback(async () => {
    setState({ phase: "busy" });
    const read = await readProveXProtocolFee(rpcUrl);
    if (!read.ok) {
      publishOnChainReality("bridge-provex", false);
      setState({ phase: "err", error: read.error });
      return;
    }
    publishOnChainReality("bridge-provex", true);
    const nextPack = {
      ...patchProveXFeePack(feePackRef.current, "provex-service", {
        bps: read.protocolBps,
        note: `on-chain protocolFee() → ${read.protocolPctLabel}`,
        source: "quote",
      }),
      packNote: `verified · orchestrator protocolFee ${read.protocolPctLabel} @ eth_call`,
    };
    updateNodeData(nodeId, {
      feePack: nextPack,
      lastOnChainFee: {
        protocolBps: read.protocolBps,
        protocolPctLabel: read.protocolPctLabel,
        at: Date.now(),
      },
    });
    setState({ phase: "ok", read, at: Date.now() });
  }, [nodeId, rpcUrl, updateNodeData]);

  useEffect(() => {
    void run();
    // Mount + RPC change only — never when feePack updates after a successful read.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [rpcUrl]);

  const livePromote =
    state.phase === "ok" && isOnChainLive(PROVEX_MODULE.id);
  const gradeTitle = livePromote
    ? realityBadgeTitle(PROVEX_MODULE.id, "live")
    : "ProveX orchestrator protocolFee()";

  const face =
    state.phase === "ok"
      ? `${state.read.protocolPctLabel} (${state.read.protocolBps} bps) · live${
          livePromote ? " · shelf promoted from eth_call" : ""
        }`
      : state.phase === "busy" || state.phase === "idle"
        ? "reading orchestrator…"
        : state.phase === "err"
          ? `rpc: ${state.error}`
          : "—";

  return (
    <div className="onchain-fee nodrag">
      <LabRpcChainWarn />
      <div className="door-fee-face">
        <span className="door-fee-title" title={gradeTitle}>
          On-chain · {face}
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
          {state.phase === "busy"
            ? "…"
            : quoteWaitSec > 0
              ? `wait ${quoteWaitSec}s`
              : "Recheck"}
        </button>
      </div>
    </div>
  );
}
