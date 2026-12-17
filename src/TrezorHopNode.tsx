/**
 * Map hop: Trezor (from) → Send → Receive (address only).
 * Receiving side is not a wallet product — just where funds land.
 */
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
import { truncateMid } from "./lib/truncateMid";
import { parseDeskAddress } from "./chain/actions/walletBasics";
import { rpcCall } from "./lib/rpcCall";
import { allowNow } from "./lib/polite";
import { useDesk } from "./desk/DeskContext";
import {
  RECEIVE_DEST_KIND_LABEL,
  TREZOR_FROM_ID,
  TREZOR_FROM_MODULE,
  TREZOR_TO_ID,
  TREZOR_TO_MODULE,
  defaultTrezorHopNodeData,
  receiveNeedsExtraContext,
  type ReceiveDestKind,
  type TrezorHopNodeData,
  type TrezorHopRole,
} from "./modules/trezor-hop";
import { TREZOR_COLORS, type TrezorColorId } from "./TrezorWalletNode";
import {
  exportAddressFromGesture,
  isSuiteConnectInited,
  warmSuiteModule,
} from "./trezor/suiteConnect";
import { plainConnectError } from "./trezor/plainConnectError";
import { splitAddrForVerify } from "./lib/addressDefense";
import { ReceiveQrFace } from "./ui/ReceiveQrFace";

export type { TrezorHopNodeData };
export type TrezorHopFlowNode = Node<TrezorHopNodeData, "trezor-hop">;

function colorFor(id: TrezorColorId | undefined) {
  return TREZOR_COLORS.find((c) => c.id === id) ?? TREZOR_COLORS[0];
}

function shortAddr(raw: string): string {
  const s = raw.trim();
  if (s.length < 12) return s || "—";
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}

export function TrezorHopNode(props: NodeProps<TrezorHopFlowNode>) {
  if (props.data.role === "to") {
    return <ReceiveAddressFace {...props} />;
  }
  return <TrezorFromFace {...props} />;
}

function TrezorFromFace({ data, id }: NodeProps<TrezorHopFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const { address, addressSource, derivationPath, setAddress } = useDesk();
  const finish = colorFor(data.colorId);
  const law = data.law || TREZOR_FROM_MODULE.law;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const busyRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    /** Desk signer is source of truth for from-card — avoid stale hop after reconnect. */
    const next =
      addressSource === "trezor" && address ? address : "";
    if ((data.address || "") === next) return;
    updateNodeData(id, { address: next });
  }, [address, addressSource, data.address, id, updateNodeData]);

  const shown =
    addressSource === "trezor" && address ? address : "";

  const getAddress = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      if (!isSuiteConnectInited()) {
        const warm = await warmSuiteModule();
        if (!mountedRef.current) return;
        if (!warm.ok) {
          setError(plainConnectError(warm.error) || "warm Suite Connect failed");
          return;
        }
      }
      /** hours-023 — sticky path: second click re-reads same account, does not rotate */
      let accountIndex = 0;
      if (addressSource === "trezor" && derivationPath) {
        const m = /\/(\d+)$/.exec(derivationPath);
        if (m) accountIndex = Number(m[1]) || 0;
      }
      const r = await exportAddressFromGesture(accountIndex);
      if (!mountedRef.current) return;
      if (!r.ok) {
        setError(plainConnectError(r.error) || "address export failed");
        return;
      }
      setAddress(r.address, r.derivationPath);
      updateNodeData(id, { address: r.address });
    } catch (e) {
      if (!mountedRef.current) return;
      setError(
        plainConnectError(e instanceof Error ? e.message : String(e)) ||
          "address export failed",
      );
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  }, [addressSource, derivationPath, id, setAddress, updateNodeData]);

  return (
    <div className="react-flow__node-trezor-wallet react-flow__node-trezor-hop role-from">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || "Trezor"}</div>
        <span className="hint treasure-role">Sending</span>
      </div>
      <div
        className="trezor-device nodrag"
        style={
          {
            "--trezor-shell": finish.shell,
            "--trezor-ink": finish.ink,
            "--trezor-screen": finish.screen,
          } as CSSProperties
        }
      >
        <div className="trezor-bezel">
          <div className="trezor-screen">
            <input
              className="trezor-name nodrag"
              value={data.deviceName ?? ""}
              placeholder="My Trezor"
              maxLength={24}
              onChange={(e) =>
                updateNodeData(id, { deviceName: e.target.value })
              }
              aria-label="Device name"
            />
            <div className="trezor-screen-line">
              {shown ? "Sending" : "Awaiting Trezor address"}
            </div>
            <div
              className={`trezor-screen-addr${shown ? "" : " dim"}`}
              title={shown || undefined}
            >
              {addressSource === "trezor" ? (
                <span className="wallet-source-chip trezor-chip">Connect</span>
              ) : addressSource === "lab" ? (
                <span
                  className="wallet-source-chip lab-chip"
                  title="Practice HD · not this Trezor card"
                >
                  Lab HD active on desk
                </span>
              ) : addressSource === "injected" ? (
                <span className="wallet-source-chip inject-chip">Browser active on desk</span>
              ) : null}{" "}
              {shown ? shortAddr(shown) : null}
              {derivationPath && addressSource === "trezor" ? (
                <span className="trezor-deriv">
                  {" "}
                  · {truncateMid(derivationPath, 18)}
                </span>
              ) : null}
            </div>
          </div>
        </div>
        <div className="trezor-btn-row">
          <button
            type="button"
            className="nodrag trezor-hw-btn"
            disabled={busy}
            onClick={() => void getAddress()}
          >
            {busy ? "…" : "Get address"}
          </button>
        </div>
      </div>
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
      </div>
      {error ? <div className="hint err">{error}</div> : null}
      <div className="hint">{law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

function ReceiveAddressFace({ data, id }: NodeProps<TrezorHopFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const { chainId, rpcUrl } = useDesk();
  const addr = data.address || "";
  const kind: ReceiveDestKind = data.destKind ?? "eoa";
  const needsCtx = receiveNeedsExtraContext(kind);
  const [probeLine, setProbeLine] = useState<string | null>(null);
  const [probing, setProbing] = useState(false);
  const [showReceive, setShowReceive] = useState(false);
  const verify = addr ? splitAddrForVerify(addr) : null;
  const mountedRef = useRef(true);
  const probeSeqRef = useRef(0);
  const kindRef = useRef(kind);
  kindRef.current = kind;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const probeCode = useCallback(async () => {
    const parsed = parseDeskAddress(addr);
    if (!parsed) {
      setProbeLine("need a valid 0x to probe");
      return;
    }
    if (!allowNow(`recv-code:${chainId}:${parsed}`, 12_000)) return;
    const seq = ++probeSeqRef.current;
    setProbing(true);
    const r = await rpcCall<string>(rpcUrl, "eth_getCode", [parsed, "latest"]);
    if (!mountedRef.current || probeSeqRef.current !== seq) return;
    setProbing(false);
    if (!r.ok) {
      setProbeLine(r.error || "probe failed");
      return;
    }
    const code = (r.result || "0x").replace(/^0x/i, "");
    if (code.length >= 2) {
      setProbeLine("has code · contract (or vault) — pick kind");
      if (kindRef.current === "eoa") {
        updateNodeData(id, { destKind: "contract" });
      }
    } else {
      setProbeLine("no code · EOA");
      if (kindRef.current !== "eoa") {
        updateNodeData(id, { destKind: "eoa" });
      }
    }
  }, [addr, chainId, id, rpcUrl, updateNodeData]);

  useEffect(() => {
    const parsed = parseDeskAddress(addr);
    if (!parsed) {
      probeSeqRef.current += 1;
      setProbing(false);
      setProbeLine(null);
      return;
    }
    const t = window.setTimeout(() => void probeCode(), 600);
    return () => window.clearTimeout(t);
  }, [addr, probeCode]);

  return (
    <div className="react-flow__node-receive-addr">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || TREZOR_TO_MODULE.label}</div>
        <span className="hint treasure-role">
          {RECEIVE_DEST_KIND_LABEL[kind]}
        </span>
      </div>
      <div className="meta truncate" title={addr || undefined}>
        {shortAddr(addr)}
      </div>
      <label className="treasure-field nodrag">
        <span className="net-rpc-label">Address</span>
        <input
          className="nodrag nowheel"
          type="text"
          spellCheck={false}
          placeholder="0x…"
          value={addr}
          onChange={(e) => updateNodeData(id, { address: e.target.value })}
          aria-label="Receiving address"
        />
      </label>
      {verify ? (
        <div className="hint nodrag" title={verify.checksum}>
          <code className="addr-verify">
            <span className="addr-edge">{verify.head}</span>
            <span className="addr-mid">{verify.mid}</span>
            <span className="addr-edge">{verify.tail}</span>
          </code>
        </div>
      ) : addr.trim() ? (
        <div className="hint warn nodrag">Need valid 0x · check middle</div>
      ) : null}
      <button
        type="button"
        className="ghost nodrag"
        disabled={!verify}
        title={verify ? "Phone QR for this receive address" : "Paste a valid address first"}
        onClick={() => setShowReceive((v) => !v)}
      >
        {showReceive ? "Hide receive QR" : "Receive / QR"}
      </button>
      {showReceive && verify ? (
        <div className="trezor-receive-qr nodrag">
          <ReceiveQrFace
            address={verify.checksum}
            hint="Phone → scan → send to this receive card (not the Trezor from-address)."
          />
        </div>
      ) : null}
      <label className="treasure-field nodrag">
        <span className="net-rpc-label">Kind</span>
        <select
          className="nodrag nowheel"
          value={kind}
          onChange={(e) =>
            updateNodeData(id, {
              destKind: e.target.value as ReceiveDestKind,
            })
          }
          aria-label="Destination kind"
        >
          <option value="eoa">EOA · plain send</option>
          <option value="contract">Contract · needs context</option>
          <option value="vault">Vault · needs context</option>
        </select>
      </label>
      {probeLine ? (
        <div className="hint truncate" title={probeLine}>
          {probing ? "probe…" : probeLine}
        </div>
      ) : null}
      {needsCtx ? (
        <details className="receive-ctx nodrag" open>
          <summary>Context</summary>
          <label className="treasure-field nodrag">
            <span className="net-rpc-label">Note</span>
            <input
              className="nodrag nowheel"
              type="text"
              placeholder={
                kind === "vault"
                  ? "vault name · deposit path TBD"
                  : "contract · what call?"
              }
              value={data.contextNote || ""}
              onChange={(e) =>
                updateNodeData(id, { contextNote: e.target.value })
              }
              aria-label="Destination context"
            />
          </label>
          <div className="hint warn">
            Plain transfer may be wrong — vault/contract deposit not wired on
            Send yet.
          </div>
        </details>
      ) : null}
      <div className="hint">{data.law || TREZOR_TO_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

function makeHop(
  role: TrezorHopRole,
  position: { x: number; y: number },
): TrezorHopFlowNode {
  return {
    id: role === "from" ? TREZOR_FROM_ID : TREZOR_TO_ID,
    type: "trezor-hop",
    position,
    data: defaultTrezorHopNodeData(role),
    deletable: true,
  };
}

export function makeTrezorFromNode(
  position = { x: 400, y: 520 },
): TrezorHopFlowNode {
  return makeHop("from", position);
}

export function makeTrezorToNode(
  position = { x: 1100, y: 520 },
): TrezorHopFlowNode {
  return makeHop("to", position);
}
