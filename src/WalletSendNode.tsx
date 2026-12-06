/**
 * Send module — Trezor (from) → clear-sign transfer → receive address.
 */
import { useCallback, useMemo } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  useStore,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import type { Address } from "viem";
import {
  parseDeskAddress,
  prepareSendErc20,
  prepareSendPls,
} from "./chain/actions/walletBasics";
import { useClearSignFlow } from "./lab/clearSignFlow";
import { PULSE_COINS } from "./modules/coins";
import {
  TREZOR_FROM_ID,
  TREZOR_TO_ID,
  receiveNeedsExtraContext,
  type TrezorHopNodeData,
} from "./modules/trezor-hop";
import {
  WALLET_SEND_ID,
  WALLET_SEND_MODULE,
  defaultWalletSendNodeData,
  type WalletSendNodeData,
} from "./modules/wallet-send";
import { confirmBroadcastLabel } from "./wallet/confirmCopy";
import { ClearSignTxSummary, reviewedWalletRecipient } from "./ui/ClearSignTxSummary";
import { LookalikeAckGate } from "./ui/LookalikeAckGate";
import { TxRiskStrip } from "./ui/TxRiskStrip";

export type { WalletSendNodeData };
export type WalletSendFlowNode = Node<WalletSendNodeData, "wallet-send">;

const SEND_TOKENS = PULSE_COINS.filter(
  (c) => c.id === "pls" || c.tags?.includes("core"),
).slice(0, 8);

function shortAddr(raw: string): string {
  const s = raw.trim();
  if (s.length < 12) return s || "—";
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}

function hopSlice(nodes: Node[], id: string) {
  const n = nodes.find((x) => x.id === id);
  const d = n?.data as TrezorHopNodeData | undefined;
  return {
    present: Boolean(n),
    address: d?.address?.trim() ?? "",
    note:
      d?.note?.trim() ||
      d?.deviceName?.trim() ||
      (id === TREZOR_FROM_ID ? "from" : "to"),
    destKind: d?.destKind,
    contextNote: d?.contextNote?.trim() ?? "",
  };
}

export function WalletSendNode({ data, id }: NodeProps<WalletSendFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const flow = useClearSignFlow();
  const fromBag = useStore((s) => hopSlice(s.nodes, TREZOR_FROM_ID));
  const toBag = useStore((s) => hopSlice(s.nodes, TREZOR_TO_ID));

  const token = useMemo(
    () => SEND_TOKENS.find((c) => c.id === data.tokenId) ?? SEND_TOKENS[0],
    [data.tokenId],
  );

  const deskFrom = flow.address?.trim() ?? "";
  const hopFrom = fromBag.address?.trim() ?? "";
  const fromAligned =
    Boolean(deskFrom) &&
    Boolean(hopFrom) &&
    deskFrom.toLowerCase() === hopFrom.toLowerCase();
  const fromMismatchHint = !hopFrom
    ? "Trezor from card empty — Get address on the hop first"
    : !deskFrom
      ? "No desk signer — Connect / Get address first"
      : !fromAligned
        ? "Hop from ≠ desk signer — reconnect or Get address again"
        : null;

  const onArm = useCallback(() => {
    if (fromMismatchHint) {
      flow.setError(fromMismatchHint);
      return;
    }
    const to = parseDeskAddress(toBag.address);
    if (!toBag.present || !to) {
      flow.setError("receive card needs a valid 0x address");
      return;
    }
    if (!token) {
      flow.setError("pick a token");
      return;
    }
    /** hours-006 — vault/contract Receive → deposit clear-sign (transfer to that address) */
    const depositish = receiveNeedsExtraContext(toBag.destKind);
    if (depositish && !toBag.contextNote) {
      flow.setError(
        `${toBag.destKind} destination needs a short context note on Receive before deposit`,
      );
      return;
    }
    const plan =
      token.id === "pls"
        ? prepareSendPls({ to, amountPls: data.amount })
        : prepareSendErc20({
            token: token.address as Address,
            tokenSymbol: token.symbol,
            decimals: token.decimals,
            to,
            amount: data.amount,
          });
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    if (depositish) {
      const kind = toBag.destKind ?? "vault";
      const note = toBag.contextNote;
      plan.title = `Deposit · ${kind}${note ? ` · ${note}` : ""}`;
      if (plan.steps[0]) {
        plan.steps[0].label = `${plan.steps[0].label} · ${kind} deposit`;
      }
    }
    flow.arm(plan);
  }, [
    data.amount,
    flow,
    fromMismatchHint,
    toBag.address,
    toBag.contextNote,
    toBag.destKind,
    toBag.present,
    token,
  ]);

  return (
    <div className="react-flow__node-wallet-send">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || WALLET_SEND_MODULE.label}</div>
      </div>
      <div className="meta">
        {shortAddr(fromBag.address)} → {shortAddr(toBag.address)}
      </div>
      <div className="hint truncate">
        {fromBag.present && toBag.present
          ? `${fromBag.note} → ${toBag.note}${
              toBag.destKind && toBag.destKind !== "eoa"
                ? ` · ${toBag.destKind}`
                : ""
            }`
          : "drop Trezor (from) + Receive on the map"}
      </div>
      {receiveNeedsExtraContext(toBag.destKind) ? (
        <div className="hint law">
          Vault/contract · Preview becomes a deposit clear-sign (context note required)
        </div>
      ) : null}
      <label className="treasure-field nodrag">
        <span className="net-rpc-label">Token</span>
        <select
          className="nodrag nowheel"
          value={token?.id ?? "pls"}
          onChange={(e) => updateNodeData(id, { tokenId: e.target.value })}
          aria-label="Send token"
        >
          {SEND_TOKENS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.symbol}
            </option>
          ))}
        </select>
      </label>
      <label className="treasure-field nodrag">
        <span className="net-rpc-label">Amount</span>
        <input
          className="nodrag nowheel"
          type="text"
          inputMode="decimal"
          placeholder="0.0"
          value={data.amount || ""}
          onChange={(e) => updateNodeData(id, { amount: e.target.value })}
          aria-label="Send amount"
        />
      </label>
      {fromMismatchHint ? (
        <div className="hint warn">{fromMismatchHint}</div>
      ) : null}
      <button
        type="button"
        className="nodrag primary"
        disabled={Boolean(fromMismatchHint)}
        title={fromMismatchHint ?? undefined}
        onClick={onArm}
      >
        Preview send
      </button>
      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <TxRiskStrip
            tokenAddress={token?.id === "pls" ? null : token?.address}
            recipient={toBag.address}
            amountHuman={data.amount}
            fromAddress={fromAligned ? hopFrom : deskFrom || null}
          />
          <LookalikeAckGate
            recipient={reviewedWalletRecipient(flow.preview[0])}
            fromAddress={fromAligned ? hopFrom : deskFrom || null}
          >
            {({ blocked }) => (
              <div className="title-row" style={{ gap: 6 }}>
                <button
                  type="button"
                  className="nodrag"
                  disabled={
                    blocked ||
                    !fromAligned ||
                    !flow.canBroadcast ||
                    flow.phase === "signing"
                  }
                  title={
                    fromMismatchHint
                      ? fromMismatchHint
                      : blocked
                        ? "Check the middle digits first (lookalike warn)"
                        : undefined
                  }
                  onClick={(event) => void flow.confirm(event.nativeEvent)}
                >
                  {confirmBroadcastLabel(
                    flow.addressSource,
                    flow.phase === "signing",
                  )}
                </button>
                <button type="button" className="nodrag" onClick={flow.cancel}>
                  Cancel
                </button>
              </div>
            )}
          </LookalikeAckGate>
        </>
      ) : null}
      {flow.error ? <div className="hint law">{flow.error}</div> : null}
      {flow.txHashes.length > 0 ? (
        <div className="hint">
          tx{" "}
          {flow.txHashes.map((h, i) => (
            <span key={`${h}-${i}`}>
              {i > 0 ? " · " : ""}
              step {i + 1} {h.slice(0, 10)}…
            </span>
          ))}
        </div>
      ) : null}
      <div className="hint">{data.law || WALLET_SEND_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeWalletSendNode(
  position = { x: 720, y: 520 },
): WalletSendFlowNode {
  return {
    id: WALLET_SEND_ID,
    type: "wallet-send",
    position,
    data: defaultWalletSendNodeData(),
    deletable: true,
  };
}
