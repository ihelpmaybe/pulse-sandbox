import { useCallback, useEffect, useRef, useState } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { TREZOR_SUITE } from "./modules/hardware";
import {
  isSuiteConnectInited,
  resetSuiteConnect,
  warmSuiteModule,
} from "./trezor/suiteConnect";
import { plainConnectError } from "./trezor/plainConnectError";
import { allowNow, msUntilAllowed, POLITE } from "./lib/polite";
import {
  formatProbeClock,
  probeBridgeHttp,
  probeSuiteHttp,
  probeStateLabel,
  suiteCardFace,
  suiteHttpPresent,
  type LocalProbeResult,
} from "./trezor/trezorProbes";

export type TrezorSuiteNodeData = {
  label: string;
  role: string;
  endpoint: string;
};

export type TrezorSuiteFlowNode = Node<TrezorSuiteNodeData, "trezor-suite">;

type ConnectStatus = "idle" | "warming" | "ready" | "error";

const checkingProbe: LocalProbeResult = {
  state: "checking",
  status: null,
  note: "",
  checkedAt: 0,
};

export function TrezorSuiteNode({ data }: NodeProps<TrezorSuiteFlowNode>) {
  const [suiteProbe, setSuiteProbe] = useState<LocalProbeResult>(checkingProbe);
  const [bridgeProbe, setBridgeProbe] =
    useState<LocalProbeResult>(checkingProbe);
  const [suiteLastOkAt, setSuiteLastOkAt] = useState<number | null>(null);
  const [bridgeLastOkAt, setBridgeLastOkAt] = useState<number | null>(null);
  const [reprobeWaitSec, setReprobeWaitSec] = useState(0);
  const [connect, setConnect] = useState<ConnectStatus>(
    isSuiteConnectInited() ? "ready" : "idle",
  );
  const [error, setError] = useState<string | null>(null);
  const [channel, setChannel] = useState<string | null>(null);
  const [probeGate, setProbeGate] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const recheckProbes = useCallback(async (force?: boolean) => {
    if (
      !force &&
      !allowNow("suite-probe-client", POLITE.reachMinClientMs)
    ) {
      const wait = Math.ceil(
        msUntilAllowed("suite-probe-client", POLITE.reachMinClientMs) / 1000,
      );
      setProbeGate(`host-budget wait ${wait}s — not a hard fail`);
      return;
    }
    setProbeGate(null);
    setSuiteProbe(checkingProbe);
    setBridgeProbe(checkingProbe);
    const [suite, bridge] = await Promise.all([
      probeSuiteHttp(),
      probeBridgeHttp(),
    ]);
    if (!mountedRef.current) return;
    setSuiteProbe(suite);
    setBridgeProbe(bridge);
    if (suiteHttpPresent(suite)) {
      setSuiteLastOkAt(suite.checkedAt);
    }
    if (bridge.state === "up") {
      setBridgeLastOkAt(bridge.checkedAt);
    }
  }, []);

  useEffect(() => {
    void recheckProbes(false);
  }, [recheckProbes]);

  useEffect(() => {
    let intervalId: number | null = null;
    const tick = () => {
      const ms = msUntilAllowed("suite-probe-client", POLITE.reachMinClientMs);
      setReprobeWaitSec(ms > 0 ? Math.ceil(ms / 1000) : 0);
      if (ms <= 0) {
        setProbeGate(null);
        if (intervalId !== null) {
          window.clearInterval(intervalId);
          intervalId = null;
        }
      }
      return ms;
    };
    if (tick() > 0) {
      intervalId = window.setInterval(tick, 500);
    }
    return () => {
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [suiteProbe.checkedAt, bridgeProbe.checkedAt, probeGate]);

  const warm = useCallback(async () => {
    setConnect("warming");
    setError(null);
    try {
      if (isSuiteConnectInited()) {
        resetSuiteConnect();
      }
      const result = await warmSuiteModule();
      if (!mountedRef.current) return;
      if (!result.ok) {
        setConnect("error");
        setError(plainConnectError(result.error));
        return;
      }
      setChannel(result.channel);
      setConnect("ready");
      await recheckProbes(true);
    } catch (e) {
      if (!mountedRef.current) return;
      setConnect("error");
      setError(
        plainConnectError(e instanceof Error ? e.message : String(e)),
      );
    }
  }, [recheckProbes]);

  const dropConnect = useCallback(() => {
    resetSuiteConnect();
    setChannel(null);
    setConnect("idle");
    setError(null);
  }, []);

  const connectLabel =
    connect === "idle"
      ? "Connect: not initialized"
      : connect === "warming"
        ? "Connect: initializing…"
        : connect === "ready"
          ? `Connect: ready${channel ? ` · ${channel}` : ""}`
          : `Connect: error · ${error ?? "unknown"}`;

  const face = suiteCardFace({
    suite: suiteProbe,
    bridge: bridgeProbe,
    connect,
  });

  return (
    <div
      className={`react-flow__node-trezor-suite suite-${face} connect-${connect}`}
    >
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label}</div>
        <button
          type="button"
          className="nodrag"
          disabled={reprobeWaitSec > 0}
          title={
            reprobeWaitSec > 0
              ? `host-budget wait ${reprobeWaitSec}s`
              : undefined
          }
          onClick={() => void recheckProbes(false)}
        >
          {reprobeWaitSec > 0 ? `wait ${reprobeWaitSec}s` : "Reprobe"}
        </button>
      </div>
      <div className="meta">{data.role} · Connect host · {data.endpoint}</div>
      {probeGate ? (
        <div className="hint">{probeGate}</div>
      ) : null}
      <div className={`status probe-suite state-${suiteProbe.state}`}>
        {probeStateLabel("Suite", suiteProbe)}
      </div>
      {suiteLastOkAt != null ? (
        <div className="hint" title={new Date(suiteLastOkAt).toISOString()}>
          Suite last site · {formatProbeClock(suiteLastOkAt)}
        </div>
      ) : null}
      <div className={`status probe-bridge state-${bridgeProbe.state}`}>
        {probeStateLabel("Bridge", bridgeProbe)}
      </div>
      {bridgeLastOkAt != null ? (
        <div className="hint" title={new Date(bridgeLastOkAt).toISOString()}>
          Bridge last ok · {formatProbeClock(bridgeLastOkAt)}
        </div>
      ) : null}
      <div className={`status connect-${connect}`}>{connectLabel}</div>
      <div className="hint">
        These checks report Suite, Bridge and Connect availability. Use the
        Trezor Wallet tile to request an address from the device.
      </div>
      <button
        type="button"
        className="nodrag primary"
        disabled={connect === "warming"}
        onClick={() => void warm()}
      >
        {connect === "ready" ? "Restart Trezor Connect" : connect === "warming" ? "Starting Trezor Connect…" : "Start Trezor Connect"}
      </button>
      {connect === "ready" ? (
        <button
          type="button"
          className="nodrag ghost"
          title="TrezorConnect.dispose — frees Suite session for this desk"
          onClick={dropConnect}
        >
          End Connect session
        </button>
      ) : null}
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeTrezorSuiteNode(
  position = { x: 820, y: 160 },
): TrezorSuiteFlowNode {
  return {
    id: "trezor-suite",
    type: "trezor-suite",
    position,
    data: {
      label: TREZOR_SUITE.label,
      role: TREZOR_SUITE.role,
      endpoint: TREZOR_SUITE.endpoint,
    },
    deletable: false,
  };
}
