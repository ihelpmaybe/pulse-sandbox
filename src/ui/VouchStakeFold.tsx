/**
 * Vouch LST deposit / unstake / claim — clear-sign fold on Wallet Watcher.
 */
import { useCallback, useEffect, useState } from "react";
import type { Address } from "viem";
import { formatEther } from "viem";
import {
  prepareVouchDepositPlan,
  prepareVouchUnstakePlan,
  prepareVouchWithdrawPlan,
} from "../chain/actions/vouchStake";
import {
  readVouchDepositMeta,
  readVouchUnclaimedWithdrawals,
} from "../chain/vouch";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { useDesk } from "../desk/DeskContext";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type VouchTab = "deposit" | "unstake" | "claim";

export function VouchStakeFold() {
  const { rpcUrl, address } = useDesk();
  const depositFlow = useClearSignFlow();
  const unstakeFlow = useClearSignFlow();
  const claimFlow = useClearSignFlow();
  const [tab, setTab] = useState<VouchTab>("deposit");
  const [amount, setAmount] = useState("");
  const [unstakeAmount, setUnstakeAmount] = useState("");
  const [claimIndices, setClaimIndices] = useState("");
  const [metaLine, setMetaLine] = useState<string | null>(null);
  const [claimHint, setClaimHint] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const m = await readVouchDepositMeta(rpcUrl);
      if (cancelled) return;
      if (!m.ok) {
        setMetaLine(null);
        return;
      }
      const min = formatEther(m.minDepositWei);
      setMetaLine(
        m.depositEnabled
          ? `Deposits open · min ${min} PLS`
          : "Deposits paused on-chain",
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [rpcUrl]);

  const loadClaimable = useCallback(async () => {
    if (!address) {
      setClaimHint("Set signer first");
      return;
    }
    const r = await readVouchUnclaimedWithdrawals(
      rpcUrl,
      address as Address,
    );
    if (!r.ok) {
      setClaimHint(r.error);
      return;
    }
    const cycleMin = Math.round(Number(r.cycleSeconds) / 60);
    if (r.indices.length === 0) {
      setClaimHint(`No claimable queue · cycle ~${cycleMin} min`);
      setClaimIndices("");
      return;
    }
    setClaimIndices(r.indices.join(", "));
    setClaimHint(`Claimable indices · cycle ~${cycleMin} min`);
  }, [address, rpcUrl]);

  const onPreviewDeposit = useCallback(() => {
    const plan = prepareVouchDepositPlan(amount);
    if ("error" in plan) {
      depositFlow.setError(plan.error);
      return;
    }
    depositFlow.arm(plan);
  }, [amount, depositFlow]);

  const onPreviewUnstake = useCallback(() => {
    const plan = prepareVouchUnstakePlan(unstakeAmount);
    if ("error" in plan) {
      unstakeFlow.setError(plan.error);
      return;
    }
    unstakeFlow.arm(plan);
  }, [unstakeAmount, unstakeFlow]);

  const onPreviewClaim = useCallback(() => {
    const indices = claimIndices
      .split(/[,\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => Number(s));
    if (indices.some((n) => !Number.isInteger(n))) {
      claimFlow.setError("bad index list");
      return;
    }
    const plan = prepareVouchWithdrawPlan(indices);
    if ("error" in plan) {
      claimFlow.setError(plan.error);
      return;
    }
    claimFlow.arm(plan);
  }, [claimFlow, claimIndices]);

  const activeFlow =
    tab === "deposit"
      ? depositFlow
      : tab === "unstake"
        ? unstakeFlow
        : claimFlow;

  return (
    <div className="vouch-stake nodrag">
      <div className="title-row" style={{ gap: 6, marginBottom: 6 }}>
        <button
          type="button"
          className={tab === "deposit" ? "active" : ""}
          onClick={() => setTab("deposit")}
        >
          Stake
        </button>
        <button
          type="button"
          className={tab === "unstake" ? "active" : ""}
          onClick={() => setTab("unstake")}
        >
          Unstake
        </button>
        <button
          type="button"
          className={tab === "claim" ? "active" : ""}
          onClick={() => setTab("claim")}
        >
          Claim
        </button>
      </div>
      {metaLine ? <div className="hint">{metaLine}</div> : null}
      {tab === "deposit" ? (
        <label className="hint">
          PLS to stake
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.0"
            inputMode="decimal"
          />
        </label>
      ) : null}
      {tab === "unstake" ? (
        <label className="hint">
          vPLS to queue
          <input
            value={unstakeAmount}
            onChange={(e) => setUnstakeAmount(e.target.value)}
            placeholder="0.0"
            inputMode="decimal"
          />
        </label>
      ) : null}
      {tab === "claim" ? (
        <>
          <label className="hint">
            Withdraw indices
            <input
              value={claimIndices}
              onChange={(e) => setClaimIndices(e.target.value)}
              placeholder="e.g. 1718, 1719"
            />
          </label>
          <button type="button" onClick={() => void loadClaimable()}>
            Load claimable
          </button>
          {claimHint ? <div className="hint">{claimHint}</div> : null}
        </>
      ) : null}
      <button
        type="button"
        onClick={
          tab === "deposit"
            ? onPreviewDeposit
            : tab === "unstake"
              ? onPreviewUnstake
              : onPreviewClaim
        }
      >
        Preview
      </button>
      {activeFlow.preview ? (
        <>
          <ClearSignTxSummary
            lines={activeFlow.preview}
            addressSource={activeFlow.addressSource}
            footer={activeFlow.hint}
          />
          <div className="title-row" style={{ gap: 6 }}>
            <button
              type="button"
              disabled={
                !activeFlow.canBroadcast || activeFlow.phase === "signing"
              }
              onClick={(event) => void activeFlow.confirm(event.nativeEvent)}
            >
              {activeFlow.phase === "signing"
                ? activeFlow.signingFace ?? "Signing…"
                : "Confirm"}
            </button>
            <button type="button" onClick={activeFlow.cancel}>
              Cancel
            </button>
          </div>
        </>
      ) : null}
      {activeFlow.error ? (
        <div className="hint law">{activeFlow.error}</div>
      ) : null}
    </div>
  );
}