import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { TREZOR_WALLET } from "./modules/hardware";
import { useDesk } from "./desk/DeskContext";
import {
  exportAddressFromGesture,
  isSuiteConnectInited,
  warmSuiteModule,
} from "./trezor/suiteConnect";
import { plainConnectError } from "./trezor/plainConnectError";
import {
  probeSuiteHttp,
  suiteHttpPresent,
  type LocalProbeResult,
} from "./trezor/trezorProbes";
import { truncateMid } from "./lib/truncateMid";
import { ReceiveQrFace } from "./ui/ReceiveQrFace";
import { POLITE, allowNow, msUntilAllowed } from "./lib/polite";

/** Suite Desktop protocol handler — opens installed app when registered. */
const SUITE_OPEN_HREF = "trezorsuite://";

/** Device shell colors — named like retail finishes, not a full Suite theme. */
export const TREZOR_COLORS = [
  { id: "black", label: "Black", shell: "#1a1a1a", ink: "#f2f2f2", screen: "#0c0c0c" },
  { id: "white", label: "White", shell: "#e8e8e8", ink: "#1a1a1a", screen: "#222" },
  { id: "green", label: "Green", shell: "#1f6b4a", ink: "#f2f2f2", screen: "#0d2418" },
  { id: "yellow", label: "Yellow", shell: "#d4b84a", ink: "#1a1a1a", screen: "#2a2410" },
  { id: "orange", label: "Orange", shell: "#c45a28", ink: "#f2f2f2", screen: "#2a1408" },
  { id: "slate", label: "Slate", shell: "#4a5564", ink: "#f2f2f2", screen: "#151a22" },
] as const;

export type TrezorColorId = (typeof TREZOR_COLORS)[number]["id"];

export type TrezorWalletNodeData = {
  label: string;
  deviceName: string;
  colorId: TrezorColorId;
  vendor: string;
  law: string;
  signingSpine: string;
};

export type TrezorWalletFlowNode = Node<TrezorWalletNodeData, "trezor-wallet">;

type Status = "checking" | "link-ready" | "need-suite" | "need-init" | "busy";

function colorFor(id: TrezorColorId | undefined) {
  return TREZOR_COLORS.find((c) => c.id === id) ?? TREZOR_COLORS[0];
}

export function TrezorWalletNode({ id, data }: NodeProps<TrezorWalletFlowNode>) {
  const {
    address,
    addressSource,
    derivationPath,
    setAddress,
    isEthHome,
    isPulseHome,
  } = useDesk();
  const { updateNodeData } = useReactFlow();
  const [status, setStatus] = useState<Status>("checking");
  const [error, setError] = useState<string | null>(null);
  const [suiteProbe, setSuiteProbe] = useState<LocalProbeResult | null>(null);
  const [showReceive, setShowReceive] = useState(false);
  const [accountIndex, setAccountIndex] = useState(0);
  const [showOnDevice, setShowOnDevice] = useState(false);
  const [probeGate, setProbeGate] = useState<string | null>(null);
  const [reprobeWaitSec, setReprobeWaitSec] = useState(0);
  const mountedRef = useRef(true);
  const busyRef = useRef(false);
  const finish = colorFor(data.colorId);
  const name = data.deviceName?.trim() || data.label || "Trezor";

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (addressSource !== "trezor") setShowReceive(false);
  }, [addressSource]);

  const refresh = useCallback(async (force?: boolean) => {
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
    if (!busyRef.current) setStatus("checking");
    const probe = await probeSuiteHttp();
    if (!mountedRef.current) return;
    setSuiteProbe(probe);
    if (busyRef.current) return;

    if (!suiteHttpPresent(probe) && !isSuiteConnectInited()) {
      setStatus("need-suite");
      return;
    }
    if (!isSuiteConnectInited()) {
      setStatus("need-init");
      return;
    }
    setStatus("link-ready");
  }, []);

  useEffect(() => {
    void refresh(true);
  }, [refresh]);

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
  }, [suiteProbe?.checkedAt, probeGate]);

  const getAddress = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setError(null);
    setStatus("busy");
    try {
      if (!isSuiteConnectInited()) {
        const warm = await warmSuiteModule();
        if (!mountedRef.current) return;
        if (!warm.ok) {
          setError(plainConnectError(warm.error));
          setStatus("need-init");
          return;
        }
      }
      const result = await exportAddressFromGesture(accountIndex, {
        showOnTrezor: showOnDevice,
      });
      if (!mountedRef.current) return;
      if (!result.ok) {
        setError(plainConnectError(result.error));
        busyRef.current = false;
        await refresh(true);
        return;
      }
      setAddress(result.address, result.derivationPath);
      setStatus("link-ready");
    } catch (e) {
      if (!mountedRef.current) return;
      setError(
        plainConnectError(e instanceof Error ? e.message : String(e)),
      );
      setStatus(isSuiteConnectInited() ? "link-ready" : "need-init");
    } finally {
      busyRef.current = false;
    }
  }, [accountIndex, refresh, setAddress, showOnDevice]);

  const statusLabel =
    status === "checking"
      ? "checking…"
      : status === "busy"
        ? showOnDevice ? "verify address on device…" : "requesting address from Suite…"
        : status === "link-ready"
          ? address && addressSource === "trezor"
            ? "linked"
            : "ready"
          : status === "need-init"
            ? "Init Suite Connect"
            : "Start Suite Desktop";

  const short = address
    ? `${address.slice(0, 6)}…${address.slice(-4)}`
    : null;

  const unreachable =
    suiteProbe &&
    (suiteProbe.state === "down" || suiteProbe.state === "unknown") &&
    status !== "busy";

  const banner =
    unreachable || status === "need-suite" || status === "need-init"
      ? unreachable
        ? `Suite unreachable · ${suiteProbe?.note ?? "not detected"} · Get address still tries Suite Web`
        : status === "need-init"
          ? "Connect not initialized — Get address warms Suite Connect (or open Suite module)."
          : "Suite Desktop not detected — Get address can still warm Suite Web popup."
      : null;

  return (
    <div
      className={`react-flow__node-trezor-wallet status-${status} color-${finish.id}${
        banner ? " has-unreach-banner" : ""
      }`}
      style={
        {
          "--trezor-shell": finish.shell,
          "--trezor-ink": finish.ink,
          "--trezor-screen": finish.screen,
        } as CSSProperties
      }
    >
      <Handle type="target" position={Position.Left} id="in" />
      {banner ? (
        <div className="trezor-unreach-banner nodrag" role="status">
          <span>{banner}</span>
          {unreachable || status === "need-suite" ? (
            <a
              className="suite-open-link"
              href={SUITE_OPEN_HREF}
              title="Open Trezor Suite Desktop (trezorsuite://)"
            >
              Open Suite
            </a>
          ) : null}
        </div>
      ) : null}
      <div className="trezor-device">
        <div className="trezor-bezel">
          <div className="trezor-screen">
            <input
              className="nodrag trezor-name"
              value={data.deviceName ?? ""}
              placeholder="Name this Trezor"
              maxLength={24}
              onChange={(e) => {
                const deviceName = e.target.value;
                updateNodeData(id, {
                  deviceName,
                  label: deviceName.trim() || TREZOR_WALLET.label,
                });
              }}
              aria-label="Device name"
            />
            <div className="trezor-screen-line">{name}</div>
            <div className={`trezor-screen-status status-${status}`}>
              {statusLabel}
            </div>
            {short ? (
              <div
                className="trezor-screen-addr"
                title={
                  derivationPath
                    ? `${address ?? ""} · ${derivationPath}`
                    : (address ?? undefined)
                }
              >
                {addressSource === "lab" ? (
                  <span
                    className="wallet-source-chip lab-chip"
                    title="Practice account derived from the lab wallet"
                  >
                    Lab HD
                  </span>
                ) : addressSource === "injected" ? (
                  <span
                    className="wallet-source-chip inject-chip"
                    title="EIP-1193 browser wallet"
                  >
                    Browser
                  </span>
                ) : addressSource === "trezor" ? (
                  <span
                    className="wallet-source-chip trezor-chip"
                    title={derivationPath ?? "device via Connect"}
                  >
                    Connect
                  </span>
                ) : null}{" "}
                {addressSource === "lab" ? (
                  <span className="hint"> · software wallet </span>
                ) : null}
                {short}
                {derivationPath ? (
                  <span className="trezor-deriv">
                    {" "}
                    · {truncateMid(derivationPath, 22)}
                  </span>
                ) : null}
              </div>
            ) : (
              <div className="trezor-screen-addr dim">no address yet</div>
            )}
          </div>
        </div>
        <div className="trezor-btn-row">
          <label className="hint nodrag" title="m/44'/60'/0'/0/n">
            acct
            <select
              className="nodrag"
              aria-label="Trezor account index"
              value={accountIndex}
              disabled={status === "busy"}
              onChange={(e) => setAccountIndex(Number(e.target.value) || 0)}
            >
              {[0, 1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="nodrag trezor-hw-btn"
            disabled={status === "busy"}
            title="Warms Suite Connect if needed · uses selected account index"
            onClick={() => void getAddress()}
          >
            {status === "busy" ? "Reading address…" : "Get address"}
          </button>
          <label
            className="hint nodrag"
            title="Show address on the Trezor screen during Get address"
          >
            <input
              type="checkbox"
              className="nodrag"
              checked={showOnDevice}
              disabled={status === "busy"}
              onChange={(e) => setShowOnDevice(e.target.checked)}
            />{" "}
            show on device
          </label>
          <button
            type="button"
            className="nodrag trezor-hw-btn"
            disabled={!address || addressSource !== "trezor"}
            title={
              addressSource !== "trezor"
                ? "Cold receive QR needs Trezor Get address (not Practice / browser)"
                : address
                  ? "Full address + Phone QR (Coinbase → here)"
                  : "Get address first"
            }
            onClick={() => setShowReceive((v) => !v)}
          >
            {showReceive ? "Hide receive" : "Receive / QR"}
          </button>
        </div>
      </div>
      {addressSource === "lab" || addressSource === "injected" ? (
        <div className="hint warn nodrag">
          {addressSource === "lab"
            ? "Practice address — not cold receive. Hit Get address on the device for Coinbase → Trezor."
            : "Browser wallet address — for cold receive use Get address on Trezor."}
        </div>
      ) : null}
      {showReceive && address && addressSource === "trezor" ? (
        <div className="trezor-receive-qr nodrag">
          <ReceiveQrFace
            address={address}
            hint="Buy on Coinbase on your phone → scan → send to this Trezor. Desk stays on the PC."
          />
        </div>
      ) : null}
      <div className="trezor-chrome nodrag">
        <div className="trezor-swatches" role="group" aria-label="Device color">
          {TREZOR_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`swatch${data.colorId === c.id ? " on" : ""}`}
              style={{ background: c.shell }}
              title={c.label}
              aria-label={c.label}
              onClick={() => updateNodeData(id, { colorId: c.id })}
            />
          ))}
        </div>
        <button
          type="button"
          className="ghost"
          disabled={reprobeWaitSec > 0}
          title={
            reprobeWaitSec > 0
              ? `host-budget wait ${reprobeWaitSec}s`
              : "Reprobe Suite HTTP"
          }
          onClick={() => void refresh()}
        >
          {reprobeWaitSec > 0 ? `wait ${reprobeWaitSec}s` : "Recheck"}
        </button>
      </div>
      {probeGate ? <div className="hint">{probeGate}</div> : null}
      {error ? <div className="hint err">{error}</div> : null}
      <div className="hint law">{data.law}</div>
      {isEthHome ? (
        <div className="hint">
          Desk on Ethereum — Get address is the same EVM key (works for Omni /
          CEX hop). Pulse modules still want PulseChain armed.
        </div>
      ) : !isPulseHome ? (
        <div className="hint">
          Desk not on Pulse — Get address still works. Pulse swaps and the bag
          need a switch to PulseChain.
        </div>
      ) : null}
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeTrezorWalletNode(
  position = { x: 1100, y: 160 },
): TrezorWalletFlowNode {
  return {
    id: "trezor-wallet",
    type: "trezor-wallet",
    position,
    data: {
      label: TREZOR_WALLET.label,
      deviceName: "My Trezor",
      colorId: "black",
      vendor: TREZOR_WALLET.vendor,
      law: TREZOR_WALLET.law,
      signingSpine: TREZOR_WALLET.signingSpine,
    },
    deletable: false,
  };
}
