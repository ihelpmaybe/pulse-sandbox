/** PHUX Vault — raw swap / join / exit paste fields. */
import { useEffect, useRef, useState } from "react";
import type { Address } from "viem";
import {
  PHUX_EXAMPLE_POOL_ID,
  PHUX_SAMPLE_JOIN_TX,
  PHUX_SAMPLE_SWAP_TX,
  digPhuxPoolIdForToken,
  phuxPinnedJoinSample,
  preparePhuxVaultExitRaw,
  preparePhuxVaultJoinRaw,
  preparePhuxVaultSwapRaw,
} from "../chain/phux";
import { PROVEX_PULSE_USDC } from "../modules/provex";
import type { useClearSignFlow } from "../lab/clearSignFlow";

type Op = "swap" | "join" | "exit";

type Props = {
  op: Op;
  setOp: (o: Op) => void;
  poolId: string;
  setPoolId: (s: string) => void;
  userData: string;
  setUserData: (s: string) => void;
  kind: string;
  setKind: (s: string) => void;
  assetIn: string;
  setAssetIn: (s: string) => void;
  assetOut: string;
  setAssetOut: (s: string) => void;
  amount: string;
  setAmount: (s: string) => void;
  limit: string;
  setLimit: (s: string) => void;
  deadline: string;
  setDeadline: (s: string) => void;
  sender: string;
  setSender: (s: string) => void;
  recipient: string;
  setRecipient: (s: string) => void;
  assets: string;
  setAssets: (s: string) => void;
  amounts: string;
  setAmounts: (s: string) => void;
  fromInternal: boolean;
  setFromInternal: (b: boolean) => void;
  toInternal: boolean;
  setToInternal: (b: boolean) => void;
  valueWei: string;
  setValueWei: (s: string) => void;
  writeHint: string;
  wpls: Address;
  flow: ReturnType<typeof useClearSignFlow>;
};

export function PhuxVaultRawPaste({
  op,
  setOp,
  poolId,
  setPoolId,
  userData,
  setUserData,
  kind,
  setKind,
  assetIn,
  setAssetIn,
  assetOut,
  setAssetOut,
  amount,
  setAmount,
  limit,
  setLimit,
  deadline,
  setDeadline,
  sender,
  setSender,
  recipient,
  setRecipient,
  assets,
  setAssets,
  amounts,
  setAmounts,
  fromInternal,
  setFromInternal,
  toInternal,
  setToInternal,
  valueWei,
  setValueWei,
  writeHint,
  wpls,
  flow,
}: Props) {
  const [digBusy, setDigBusy] = useState(false);
  const mountedRef = useRef(true);
  const digEpochRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      digEpochRef.current += 1;
    };
  }, []);

  const signing = flow.phase === "signing";

  const cancelDraft = () => {
    if (!signing) flow.cancel();
  };
  const onEdit = <T,>(setter: (v: T) => void) => (v: T) => {
    cancelDraft();
    setter(v);
  };

  const digPool = async (token: Address) => {
    if (signing) return;
    const epoch = ++digEpochRef.current;
    setDigBusy(true);
    try {
      const r = await digPhuxPoolIdForToken(token, 0);
      if (!mountedRef.current || digEpochRef.current !== epoch) return;
      if ("error" in r) {
        flow.setError(r.error);
        return;
      }
      cancelDraft();
      setPoolId(r.poolId);
    } catch (e) {
      if (!mountedRef.current || digEpochRef.current !== epoch) return;
      flow.setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (mountedRef.current && digEpochRef.current === epoch) {
        setDigBusy(false);
      }
    }
  };

  const arm = () => {
    if (signing) return;
    let plan;
    if (op === "swap") {
      plan = preparePhuxVaultSwapRaw({
        poolId,
        kind,
        assetIn,
        assetOut,
        amount,
        userData,
        limit,
        deadline,
        sender,
        recipient,
        fromInternalBalance: fromInternal,
        toInternalBalance: toInternal,
        valueWei,
      });
    } else if (op === "join") {
      plan = preparePhuxVaultJoinRaw({
        poolId,
        sender,
        recipient,
        assets,
        maxAmountsIn: amounts,
        userData,
        fromInternalBalance: fromInternal,
        valueWei,
      });
    } else {
      plan = preparePhuxVaultExitRaw({
        poolId,
        sender,
        recipient,
        assets,
        minAmountsOut: amounts,
        userData,
        toInternalBalance: toInternal,
      });
    }
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  };

  return (
    <details className="nodrag" style={{ marginTop: 6 }}>
      <summary className="hint">Raw paste (swap / join / exit)</summary>
      <div className="hint fine">
        Example poolId (USDC index 0): {PHUX_EXAMPLE_POOL_ID.slice(0, 18)}… · scan
        join {PHUX_SAMPLE_JOIN_TX.slice(0, 12)}… · swap{" "}
        {PHUX_SAMPLE_SWAP_TX.slice(0, 12)}…
      </div>
      <button
        type="button"
        className="nodrag"
        disabled={signing}
        onClick={() => {
          cancelDraft();
          setPoolId(PHUX_EXAMPLE_POOL_ID);
        }}
      >
        Use example poolId
      </button>
      <button
        type="button"
        className="nodrag"
        disabled={digBusy || signing}
        onClick={() => void digPool(PROVEX_PULSE_USDC as Address)}
      >
        {digBusy ? "Reading pool…" : "Dig USDC pool 0"}
      </button>
      <button
        type="button"
        className="nodrag"
        disabled={digBusy || signing}
        onClick={() => void digPool(wpls)}
      >
        {digBusy ? "Reading pool…" : "Dig WPLS pool 0"}
      </button>
      <button
        type="button"
        className="nodrag"
        disabled={signing}
        onClick={() => {
          const r = phuxPinnedJoinSample();
          if ("error" in r) {
            flow.setError(r.error);
            return;
          }
          cancelDraft();
          setOp("join");
          setPoolId(r.poolId);
          setUserData(r.userData);
          setSender(r.sender);
          setRecipient(r.recipient);
          setAssets(r.assets.join(","));
          setAmounts(r.maxAmountsIn.map(String).join(","));
          setFromInternal(r.fromInternalBalance);
        }}
      >
        Load scan join sample
      </button>
      <div className="hint law">W {writeHint}</div>
      <label className="hint">
        Op
        <select
          value={op}
          disabled={signing}
          onChange={(e) => onEdit(setOp)(e.target.value as Op)}
          className="nodrag"
        >
          <option value="swap">swap</option>
          <option value="join">joinPool</option>
          <option value="exit">exitPool</option>
        </select>
      </label>
      <label className="hint">
        poolId (bytes32)
        <input value={poolId} disabled={signing} onChange={(e) => onEdit(setPoolId)(e.target.value)} />
      </label>
      <label className="hint">
        userData (hex)
        <input value={userData} disabled={signing} onChange={(e) => onEdit(setUserData)(e.target.value)} />
      </label>
      <label className="hint">
        sender
        <input value={sender} disabled={signing} onChange={(e) => onEdit(setSender)(e.target.value)} />
      </label>
      <label className="hint">
        recipient
        <input value={recipient} disabled={signing} onChange={(e) => onEdit(setRecipient)(e.target.value)} />
      </label>
      {op === "swap" ? (
        <>
          <label className="hint">
            kind (0=in · 1=out)
            <input value={kind} disabled={signing} onChange={(e) => onEdit(setKind)(e.target.value)} />
          </label>
          <label className="hint">
            assetIn
            <input value={assetIn} disabled={signing} onChange={(e) => onEdit(setAssetIn)(e.target.value)} />
          </label>
          <label className="hint">
            assetOut
            <input value={assetOut} disabled={signing} onChange={(e) => onEdit(setAssetOut)(e.target.value)} />
          </label>
          <label className="hint">
            amount
            <input value={amount} disabled={signing} onChange={(e) => onEdit(setAmount)(e.target.value)} />
          </label>
          <label className="hint">
            limit
            <input value={limit} disabled={signing} onChange={(e) => onEdit(setLimit)(e.target.value)} />
          </label>
          <label className="hint">
            deadline (unix)
            <input value={deadline} disabled={signing} onChange={(e) => onEdit(setDeadline)(e.target.value)} />
          </label>
          <label className="hint">
            <input
              type="checkbox"
              disabled={signing}
              checked={fromInternal}
              onChange={(e) => onEdit(setFromInternal)(e.target.checked)}
            />
            fromInternalBalance
          </label>
          <label className="hint">
            <input
              type="checkbox"
              disabled={signing}
              checked={toInternal}
              onChange={(e) => onEdit(setToInternal)(e.target.checked)}
            />
            toInternalBalance
          </label>
          <label className="hint">
            msg.value wei (optional)
            <input value={valueWei} disabled={signing} onChange={(e) => onEdit(setValueWei)(e.target.value)} />
          </label>
        </>
      ) : (
        <>
          <label className="hint">
            assets (comma-separated)
            <input value={assets} disabled={signing} onChange={(e) => onEdit(setAssets)(e.target.value)} />
          </label>
          <label className="hint">
            {op === "join" ? "maxAmountsIn" : "minAmountsOut"}
            <input value={amounts} disabled={signing} onChange={(e) => onEdit(setAmounts)(e.target.value)} />
          </label>
          {op === "join" ? (
            <>
              <label className="hint">
                <input
                  type="checkbox"
                  disabled={signing}
                  checked={fromInternal}
                  onChange={(e) => onEdit(setFromInternal)(e.target.checked)}
                />
                fromInternalBalance
              </label>
              <label className="hint">
                msg.value wei (optional)
                <input value={valueWei} disabled={signing} onChange={(e) => onEdit(setValueWei)(e.target.value)} />
              </label>
            </>
          ) : (
            <label className="hint">
              <input
                type="checkbox"
                disabled={signing}
                checked={toInternal}
                onChange={(e) => onEdit(setToInternal)(e.target.checked)}
              />
              toInternalBalance
            </label>
          )}
        </>
      )}
      <button
        type="button"
        className="nodrag"
        disabled={signing}
        onClick={() => arm()}
      >
        Preview plan
      </button>
    </details>
  );
}