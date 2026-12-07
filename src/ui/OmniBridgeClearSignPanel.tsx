/**
 * OmniBridge relayTokens clear-sign — ERC-20 both directions.
 * ETH→Pulse needs Ethereum RPC (desk warns); Pulse→ETH burns on Pulse.
 */
import { useCallback, useEffect, useState } from "react";
import type { Address } from "viem";
import {
  OMNI_ETH_CHAIN_NOTE,
  prepareOmniRelayErc20,
  type OmniDirection,
} from "../chain/omnibridgeTx";
import { PULSE_COINS } from "../modules/coins";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { useDesk } from "../desk/DeskContext";
import {
  DEFAULT_ETH_RPC_URL,
  ETH_MAINNET_CHAIN_ID,
} from "../modules/ethereum-rpc-endpoints";
import { armDeskChain } from "../desk/armDeskChain";
import { PULSECHAIN } from "../modules/pulsechain";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { OmniBridgeClaimClearSignSection } from "./OmniBridgeClaimClearSignSection";
import {
  omniBroadcastChainId,
  omniEthToPulseDeskLine,
  omniWrongChainBlock,
} from "../chain/omniBridgeDeskGate";

const BRIDGEABLE = PULSE_COINS.filter(
  (c) =>
    c.tags?.includes("bridged") ||
    c.id === "hex" ||
    c.id === "usdc-bridged" ||
    c.id === "dai",
);

export function OmniBridgeClearSignPanel({
  direction,
  feeFace,
}: {
  direction: OmniDirection;
  feeFace?: string | null;
}) {
  const {
    address,
    chainId,
    addressSource,
    setDeskChain,
    setRpcUrl,
  } = useDesk();
  const flow = useClearSignFlow();
  const deskOnEth = chainId === ETH_MAINNET_CHAIN_ID;
  const deskOnPulse = chainId === PULSECHAIN.chainId;

  const inbound = direction === "eth-to-pulse";
  const sourceChain = omniBroadcastChainId(direction);
  const sourceLabel = inbound ? "Ethereum" : "PulseChain";
  const [pendingArm, setPendingArm] = useState(false);
  const [armFailure, setArmFailure] = useState<{
    chainId: number;
    hint: string;
  } | null>(null);
  const armHint = addressSource === "injected" && armFailure?.chainId === sourceChain
    ? armFailure.hint
    : null;

  const armSourceChain = async () => {
    setPendingArm(true);
    try {
      const result = await armDeskChain({
        chainId: sourceChain,
        setDeskChain,
        setRpcUrl,
        rpcUrl: inbound ? DEFAULT_ETH_RPC_URL : DEFAULT_RPC_URL,
        addressSource,
        label: sourceLabel,
      });
      setArmFailure(result.wallet === "failed" || result.wallet === "no-provider"
        ? { chainId: sourceChain, hint: result.hint ?? "Wallet switch failed." }
        : null);
    } finally {
      setPendingArm(false);
    }
  };
  const [tokenId, setTokenId] = useState(BRIDGEABLE[0]?.id ?? "usdc-bridged");
  const [amount, setAmount] = useState("");
  const [receiverRaw, setReceiverRaw] = useState("");

  const token = BRIDGEABLE.find((c) => c.id === tokenId) ?? BRIDGEABLE[0];
  const [claimBurnTx, setClaimBurnTx] = useState("");

  useEffect(() => {
    if (direction !== "pulse-to-eth") return;
    if (flow.txHashes.length === 0) return;
    const last = flow.txHashes[flow.txHashes.length - 1];
    if (last) setClaimBurnTx(last);
  }, [direction, flow.txHashes]);

  const onArm = useCallback(() => {
    const wrongChain = omniWrongChainBlock(direction, chainId);
    if (wrongChain) {
      flow.setError(wrongChain);
      return;
    }
    if (!token?.address) {
      flow.setError("pick a bridged token");
      return;
    }
    const receiver = (receiverRaw.trim() || address || "") as string;
    if (!/^0x[a-fA-F0-9]{40}$/.test(receiver)) {
      flow.setError("set receiver (or desk address)");
      return;
    }
    const plan = prepareOmniRelayErc20({
      direction,
      token: token.address as Address,
      tokenSymbol: token.symbol,
      decimals: token.decimals,
      amount,
      receiver: receiver as Address,
    });
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [address, amount, chainId, direction, flow, receiverRaw, token]);

  return (
    <>
    <details className="omni-clear-sign nodrag">
      <summary>
        {direction === "eth-to-pulse"
          ? "ETH→Pulse relay · clear-sign"
          : "Pulse→ETH burn · clear-sign"}
      </summary>
      <div className="hint law">{OMNI_ETH_CHAIN_NOTE}</div>
      {inbound ? (
        <div
          className={
            omniWrongChainBlock(direction, chainId)
              ? "hint warn"
              : feeFace && feeFace !== "fee unknown"
                ? "hint addr-live"
                : "hint warn"
          }
          role="status"
        >
          {omniEthToPulseDeskLine(feeFace, chainId)}
        </div>
      ) : (
        <div className={feeFace && feeFace !== "fee unknown" ? "hint addr-live" : "hint warn"}>
          {feeFace && feeFace !== "fee unknown"
            ? `Fee before send · ${feeFace} of ${token?.symbol ?? "asset"}`
            : "Fee unknown — not zero. Recheck on-chain getFee before send."}
        </div>
      )}
      {chainId !== sourceChain || armHint || pendingArm ? (
        <div className="hint warn" role="status">
          {pendingArm
            ? `Switching to ${sourceLabel}…`
            : armHint ?? `Arm ${sourceLabel} for this bridge direction.`}
          <div className="swap-actions" style={{ marginTop: 6 }}>
            <button
              type="button"
              className="primary nodrag"
              disabled={pendingArm}
              onClick={armSourceChain}
            >
              {armHint ? "Retry wallet switch" : `Arm ${sourceLabel}`}
            </button>
          </div>
        </div>
      ) : (
        <div className="hint addr-live">
          {inbound
            ? "Desk on Ethereum for the relay."
            : "Desk on PulseChain for the burn. Claim separately on Ethereum."}
        </div>
      )}
      <label className="hint">
        Token
        <select value={tokenId} onChange={(e) => setTokenId(e.target.value)}>
          {BRIDGEABLE.map((c) => (
            <option key={c.id} value={c.id}>
              {c.symbol}
              {c.address
                ? ` · ${c.address.slice(0, 6)}…${c.address.slice(-4)}`
                : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="hint">
        Amount
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.0"
        />
      </label>
      <label className="hint">
        Receiver (other chain)
        <input
          value={receiverRaw}
          onChange={(e) => setReceiverRaw(e.target.value)}
          placeholder={address ? `${address.slice(0, 10)}… (desk)` : "0x…"}
          spellCheck={false}
        />
      </label>
      <button
        type="button"
        onClick={onArm}
        disabled={
          pendingArm ||
          Boolean(armHint) ||
          chainId !== sourceChain
        }
        title={
          chainId !== sourceChain
            ? omniWrongChainBlock(direction, chainId) ?? undefined
            : undefined
        }
      >
        Preview relay
      </button>
      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <div className="title-row" style={{ gap: 6 }}>
            <button
              type="button"
              disabled={
                pendingArm || Boolean(armHint) ||
                !flow.canBroadcast ||
                flow.phase === "signing" ||
                (direction === "eth-to-pulse" ? !deskOnEth : !deskOnPulse)
              }
              title={
                direction === "eth-to-pulse" && !deskOnEth
                  ? "ETH→Pulse confirm blocked while desk is not on Ethereum"
                  : direction === "pulse-to-eth" && !deskOnPulse
                    ? "Pulse→ETH burn blocked while desk is not on Pulse"
                    : undefined
              }
              onClick={(event) => void flow.confirm(event.nativeEvent)}
            >
              {flow.phase === "signing"
                ? flow.signingFace ?? "Signing…"
                : direction === "eth-to-pulse"
                  ? "Confirm ETH→Pulse"
                  : "Confirm Pulse→ETH burn"}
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
          tx {flow.txHashes.map((h) => h.slice(0, 10)).join(" · ")}…
        </div>
      ) : null}
    </details>
    {direction === "pulse-to-eth" ? (
      <OmniBridgeClaimClearSignSection burnTxSeed={claimBurnTx} />
    ) : null}
    </>
  );
}
