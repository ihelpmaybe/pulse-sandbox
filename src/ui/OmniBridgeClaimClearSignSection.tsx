/**
 * OmniBridge Pulse→ETH claim corridor — burn hash → load → sigs → preview → confirm.
 */
import { useCallback, useEffect, useState } from "react";
import {
  OMNI_CLAIM_ETH_NOTE,
  OMNI_CLAIM_FETCH_HINT,
  prepareOmniClaimEth,
} from "../chain/omnibridgeTx";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { DEFAULT_ETH_RPC_URL, ETH_MAINNET_CHAIN_ID } from "../modules/ethereum-rpc-endpoints";
import {
  DEFAULT_RPC_URL,
  PULSE_DESK_CHAIN_ID,
} from "../modules/rpc-endpoints";
import { pingHttpRpc } from "../lib/rpcPing";
import { estimateGasViaRpc } from "../fees/pulsexHop";
import { ClearSignTxSummary, type ClearSignTxLine } from "./ClearSignTxSummary";
import { DeskChainRpcHelper } from "./DeskChainRpcHelper";
import {
  useOmniClaimCorridor,
  type OmniCorridorStep,
} from "./useOmniClaimCorridor";
import { omniPendingStore } from "../lib/omniPendingMessages";
import {
  notifyOmniPendingListChanged,
  OmniPendingMessagesList,
} from "./OmniPendingMessagesList";

const STEPS: { id: OmniCorridorStep; label: string }[] = [
  { id: "burn", label: "Burn hash" },
  { id: "load", label: "Load" },
  { id: "sigs", label: "Fetch sigs" },
  { id: "preview", label: "Preview" },
  { id: "confirm", label: "Confirm" },
];

function hasMessageBytes(message: string): boolean {
  const s = message.trim().replace(/\s/g, "");
  if (!s) return false;
  const with0x = s.startsWith("0x") ? s : `0x${s}`;
  return with0x.length > 2;
}

/** hours-056 — stuck = signatures, other chain, or wait — not a generic fail */
function stuckLine(
  phase: string,
  fetchErr: string | null,
  ethRpcOk: boolean,
  messageReady: boolean,
): string | null {
  if (phase === "waiting-sigs" || phase === "fetching-sigs") {
    return "Stuck on wait — Home AMB signatures not in yet";
  }
  if (fetchErr) {
    const lower = fetchErr.toLowerCase();
    if (lower.includes("sig") || lower.includes("validator")) {
      return "Stuck on signatures — blob missing or still empty";
    }
    if (lower.includes("rpc") || lower.includes("chain")) {
      return "Stuck on the other chain — Pulse RPC for the burn, Ethereum for claim";
    }
  }
  if (messageReady && !ethRpcOk) {
    return "Stuck on the other chain — desk is not on Ethereum for claim";
  }
  return null;
}

type Props = {
  /** Auto-filled after Pulse→ETH relay Confirm. */
  burnTxSeed?: string;
};

export function OmniBridgeClaimClearSignSection({ burnTxSeed = "" }: Props) {
  const { rpcUrl, address } = useDesk();
  const flow = useClearSignFlow();
  const [message, setMessage] = useState("");
  const [signatures, setSignatures] = useState("");
  const [burnTx, setBurnTx] = useState(burnTxSeed);
  const [reviewedClaim, setReviewedClaim] = useState<{
    burnTx: string;
    message: string;
    signatures: string;
  } | null>(null);
  const [ethRpcOk, setEthRpcOk] = useState(false);
  const [estimate, setEstimate] = useState<{
    line: ClearSignTxLine;
    sender: string;
    gas: bigint | null;
  } | null>(null);

  useEffect(() => {
    if (burnTxSeed.trim()) setBurnTx(burnTxSeed.trim());
  }, [burnTxSeed]);

  const corridor = useOmniClaimCorridor({
    rpcUrl,
    burnTx,
    message,
    signatures,
    setMessage,
    setSignatures,
  });

  useEffect(() => {
    const hash = burnTx.trim();
    if (!/^0x[a-fA-F0-9]{64}$/.test(hash)) return;
    omniPendingStore.upsert({
      burnTx: hash,
      phase: corridor.phase === "idle" ? "loading-msg" : corridor.phase,
      message,
    });
    notifyOmniPendingListChanged();
  }, [burnTx, corridor.phase, message]);

  useEffect(() => {
    if (flow.txHashes.length === 0 || !burnTx.trim()) return;
    omniPendingStore.upsert({ burnTx: burnTx.trim(), phase: "claimed", message });
    notifyOmniPendingListChanged();
  }, [burnTx, flow.txHashes.length, message]);

  const onArm = useCallback(() => {
    const plan = prepareOmniClaimEth({ message, signatures });
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    if (!flow.arm(plan)) return;
    setReviewedClaim({ burnTx, message, signatures });
  }, [burnTx, flow, message, signatures]);

  const canPreview =
    corridor.phase === "ready" &&
    hasMessageBytes(message) &&
    hasMessageBytes(signatures);

  const currentPreview =
    reviewedClaim?.burnTx === burnTx &&
    reviewedClaim.message === message &&
    reviewedClaim.signatures === signatures
      ? flow.preview
      : null;

  const claimLine = currentPreview?.[0];
  useEffect(() => {
    if (!address || !claimLine?.to) return;
    let active = true;
    const finish = (gas: bigint | null) => {
      if (active) setEstimate({ line: claimLine, sender: address, gas });
    };
    void estimateGasViaRpc(DEFAULT_ETH_RPC_URL, address as `0x${string}`, {
      to: claimLine.to as `0x${string}`,
      data: claimLine.data,
      value: claimLine.valueWei,
    }).then(finish, () => finish(null));
    return () => { active = false; };
  }, [address, claimLine]);
  const currentEstimate = estimate?.line === claimLine && estimate?.sender === address
    ? estimate : null;

  const canConfirmEth =
    currentPreview &&
    flow.canBroadcast &&
    ethRpcOk &&
    flow.phase !== "signing";

  return (
    <details className="omni-clear-sign-claim nodrag" open>
      <summary>Pulse→ETH claim corridor</summary>
      <div className="hint law">{OMNI_CLAIM_ETH_NOTE}</div>
      <div className="hint">
        Main path: paste burn hash → desk loads message + validator sigs (no
        hand-pasting signatures). Paste boxes stay under Advanced.
      </div>
      <div className="hint">{OMNI_CLAIM_FETCH_HINT}</div>

      <OmniPendingMessagesList
        activeBurnTx={burnTx}
        onSelect={(hash) => setBurnTx(hash)}
      />

      <div
        className="title-row omni-corridor-steps"
        style={{ flexWrap: "wrap", gap: 6, marginBottom: 8 }}
      >
        {STEPS.map((s, i) => {
          const done = corridor.stepDone(s.id);
          const active = corridor.activeStep === s.id;
          return (
            <span
              key={s.id}
              className={`hint${done ? " ok" : ""}${active ? " warn" : ""}`}
              style={{ fontSize: "0.85em" }}
            >
              {i + 1}. {s.label}
              {done ? " ✓" : active ? " …" : ""}
            </span>
          );
        })}
      </div>

      <DeskChainRpcHelper
        requiredChainId={PULSE_DESK_CHAIN_ID}
        requiredLabel="PulseChain"
        switchUrl={DEFAULT_RPC_URL}
      />

      <label className="hint">
        ① Pulse burn tx hash
        <input
          value={burnTx}
          onChange={(e) => setBurnTx(e.target.value)}
          placeholder="0x… (auto-loads message + sigs)"
          spellCheck={false}
        />
      </label>
      <div className="title-row" style={{ gap: 6, marginBottom: 8 }}>
        <button type="button" onClick={() => corridor.runCorridor()}>
          Run corridor
        </button>
        {corridor.phase === "waiting-sigs" ? (
          <button type="button" onClick={() => void corridor.manualRetrySigs()}>
            Retry sigs now
          </button>
        ) : null}
      </div>

      <details className="nodrag">
        <summary className="hint">Advanced · paste message / signatures</summary>
        <label className="hint">
          Message (`encodedData`)
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="auto from burn tx"
            rows={2}
            spellCheck={false}
            readOnly={corridor.phase === "loading-msg"}
          />
        </label>
        <label className="hint">
          Signatures (validator blob)
          <textarea
            value={signatures}
            onChange={(e) => setSignatures(e.target.value)}
            placeholder="auto from Home AMB"
            rows={2}
            spellCheck={false}
            readOnly={
              corridor.phase === "fetching-sigs" ||
              corridor.phase === "waiting-sigs"
            }
          />
        </label>
      </details>

      {corridor.status ? <div className="hint">{corridor.status}</div> : null}
      {corridor.pollHint ? (
        <div className="hint warn">
          {corridor.pollHint}
          {corridor.pollCount > 0
            ? ` · poll ${corridor.pollCount}/${24}`
            : null}
        </div>
      ) : null}
      {corridor.fetchErr ? (
        <div className="hint law">{corridor.fetchErr}</div>
      ) : null}
      {stuckLine(corridor.phase, corridor.fetchErr, ethRpcOk, canPreview) ? (
        <div className="hint warn">
          {stuckLine(corridor.phase, corridor.fetchErr, ethRpcOk, canPreview)}
        </div>
      ) : null}

      {corridor.stepDone("burn") ? (
        <div
          className={
            corridor.phase === "ready" ? "hint addr-live" : "hint warn"
          }
        >
          {corridor.phase === "ready"
            ? "Message ready · claim clear-sign available"
            : corridor.phase === "waiting-sigs" ||
                corridor.phase === "fetching-sigs"
              ? "Pending message · waiting validator sigs · claim locked"
              : corridor.phase === "loading-msg"
                ? "Pending message · loading from burn"
                : `Message ${burnTx.slice(0, 10)}… · not claimable yet`}
        </div>
      ) : null}

      <div className="title-row" style={{ gap: 6, marginBottom: 8 }}>
        <button
          type="button"
          disabled={!canPreview}
          title={!canPreview ? "Claim only when the message is ready" : undefined}
          onClick={onArm}
        >
          ④ Preview claim
        </button>
      </div>

      <EthRpcGate onOkChange={setEthRpcOk} />

      {currentPreview ? (
        <>
          <ClearSignTxSummary
            lines={currentPreview}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <details>
            <summary>Review claim calldata</summary>
            <p className="hint">The signed bridge message determines the token, amount, and recipient.</p>
            <code style={{ overflowWrap: "anywhere" }}>{currentPreview[0]?.data}</code>
          </details>
          {!address ? (
            <div className="hint">Select a sender address to estimate claim gas.</div>
          ) : currentEstimate?.gas != null ? (
            <div className="hint addr-live">Claim gas · {currentEstimate.gas.toString()} gas</div>
          ) : currentEstimate || !claimLine?.to ? (
            <div className="hint warn">Claim gas estimate unavailable</div>
          ) : (
            <div className="hint">Claim gas · estimating…</div>
          )}
          <div className="title-row" style={{ gap: 6 }}>
            <button
              type="button"
              disabled={!canConfirmEth}
              onClick={(event) => void flow.confirm(event.nativeEvent)}
              title={
                !ethRpcOk
                  ? "Switch desk RPC to Ethereum (chainId 1) first"
                  : undefined
              }
            >
              {flow.phase === "signing"
                ? flow.signingFace ?? "Signing…"
                : "⑤ Confirm on Ethereum"}
            </button>
            <button type="button" onClick={flow.cancel}>
              Cancel
            </button>
          </div>
        </>
      ) : null}
      {flow.error ? <div className="hint law">{flow.error}</div> : null}
      {flow.txHashes.length > 0 ? (
        <div className="hint">
          claim tx {flow.txHashes.map((h) => h.slice(0, 10)).join(" · ")}…
        </div>
      ) : null}
    </details>
  );
}

/** Child so probe re-runs when user switches RPC from helper. */
function EthRpcGate({ onOkChange }: { onOkChange: (ok: boolean) => void }) {
  const { rpcUrl } = useDesk();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setOk(false);
    onOkChange(false);
    void pingHttpRpc(rpcUrl, ETH_MAINNET_CHAIN_ID).then((r) => {
      if (cancelled) return;
      const matched = r.ok && r.chainId === ETH_MAINNET_CHAIN_ID;
      setOk(matched);
      onOkChange(matched);
    });
    return () => {
      cancelled = true;
    };
  }, [onOkChange, rpcUrl]);

  return (
  <>
      <DeskChainRpcHelper
        requiredChainId={ETH_MAINNET_CHAIN_ID}
        requiredLabel="Ethereum mainnet"
        switchUrl={DEFAULT_ETH_RPC_URL}
      />
      {ok ? (
        <div className="hint">Desk on Ethereum · ready for claim</div>
      ) : null}
    </>
  );
}
