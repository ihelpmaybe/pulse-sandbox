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

  const [armHint, setArmHint] = useState<string | null>(null);
  const armEthereum = useCallback(() => {
    setArmHint(null);
    void armDeskChain({
      chainId: ETH_MAINNET_CHAIN_ID,
      setDeskChain,
      setRpcUrl,
      rpcUrl: DEFAULT_ETH_RPC_URL,
      addressSource,
      label: "Ethereum",
    }).then((r) => {
      if (r.wallet === "failed" || r.wallet === "no-provider") {
        setArmHint(r.hint);
      }
    });
  }, [addressSource, setDeskChain, setRpcUrl]);

  const armPulse = useCallback(() => {
    setArmHint(null);
    void armDeskChain({
      chainId: PULSECHAIN.chainId,
      setDeskChain,
      setRpcUrl,
      rpcUrl: DEFAULT_RPC_URL,
      addressSource,
      label: "PulseChain",
    }).then((r) => {
      if (r.wallet === "failed" || r.wallet === "no-provider") {
        setArmHint(r.hint);
      }
    });
  }, [addressSource, setDeskChain, setRpcUrl]);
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
  }, [address, amount, direction, flow, receiverRaw, token]);

  return (
    <>
    <details className="omni-clear-sign nodrag">
      <summary>
        {direction === "eth-to-pulse"
          ? "ETH→Pulse relay · clear-sign"
          : "Pulse→ETH burn · clear-sign"}
      </summary>
      <div className="hint law">{OMNI_ETH_CHAIN_NOTE}</div>
      <div className={feeFace && feeFace !== "fee unknown" ? "hint addr-live" : "hint warn"}>
        {feeFace && feeFace !== "fee unknown"
          ? `Fee before send · ${feeFace} of ${token?.symbol ?? "asset"}`
          : "Fee unknown — not zero. Recheck on-chain getFee before send."}
      </div>
      {direction === "eth-to-pulse" ? (
        deskOnEth ? (
          <div className="hint addr-live">
            Desk on Ethereum · OK to Confirm for ETH→Pulse
          </div>
        ) : (
          <div className="hint warn">
            Wrong chain — ETH→Pulse does not confirm on Pulse. Arm Ethereum.
            <div className="swap-actions" style={{ marginTop: 6 }}>
              <button
                type="button"
                className="primary nodrag"
                onClick={armEthereum}
              >
                Arm Ethereum
              </button>
            </div>
            {armHint ? <div className="hint warn">{armHint}</div> : null}
          </div>
        )
      ) : deskOnPulse ? (
        <div className="hint addr-live">
          Desk on Pulse · OK to Confirm Pulse→ETH burn (claim is a later ETH
          sign)
        </div>
      ) : (
        <div className="hint warn">
          Wrong chain — Pulse→ETH burn does not confirm on Ethereum. Arm Pulse.
          <div className="swap-actions" style={{ marginTop: 6 }}>
            <button
              type="button"
              className="primary nodrag"
              onClick={armPulse}
            >
              Arm PulseChain
            </button>
          </div>
          {armHint ? <div className="hint warn">{armHint}</div> : null}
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
      <button type="button" onClick={onArm}>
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
              onClick={() => void flow.confirm()}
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
    ) : (
      <OmniBridgeClaimClearSignSection />
    )}
    </>
  );
}
