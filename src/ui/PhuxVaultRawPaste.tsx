/** PHUX Vault — raw swap / join / exit paste fields. */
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
  const arm = () => {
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
        onClick={() => {
          setPoolId(PHUX_EXAMPLE_POOL_ID);
        }}
      >
        Use example poolId
      </button>
      <button
        type="button"
        className="nodrag"
        onClick={() => {
          void (async () => {
            const r = await digPhuxPoolIdForToken(PROVEX_PULSE_USDC as Address, 0);
            if ("error" in r) {
              flow.setError(r.error);
              return;
            }
            setPoolId(r.poolId);
          })();
        }}
      >
        Dig USDC pool 0
      </button>
      <button
        type="button"
        className="nodrag"
        onClick={() => {
          void (async () => {
            const r = await digPhuxPoolIdForToken(wpls, 0);
            if ("error" in r) {
              flow.setError(r.error);
              return;
            }
            setPoolId(r.poolId);
          })();
        }}
      >
        Dig WPLS pool 0
      </button>
      <button
        type="button"
        className="nodrag"
        onClick={() => {
          const r = phuxPinnedJoinSample();
          if ("error" in r) {
            flow.setError(r.error);
            return;
          }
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
          onChange={(e) => setOp(e.target.value as Op)}
          className="nodrag"
        >
          <option value="swap">swap</option>
          <option value="join">joinPool</option>
          <option value="exit">exitPool</option>
        </select>
      </label>
      <label className="hint">
        poolId (bytes32)
        <input value={poolId} onChange={(e) => setPoolId(e.target.value)} />
      </label>
      <label className="hint">
        userData (hex)
        <input value={userData} onChange={(e) => setUserData(e.target.value)} />
      </label>
      <label className="hint">
        sender
        <input value={sender} onChange={(e) => setSender(e.target.value)} />
      </label>
      <label className="hint">
        recipient
        <input
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
        />
      </label>
      {op === "swap" ? (
        <>
          <label className="hint">
            kind (0=in · 1=out)
            <input value={kind} onChange={(e) => setKind(e.target.value)} />
          </label>
          <label className="hint">
            assetIn
            <input
              value={assetIn}
              onChange={(e) => setAssetIn(e.target.value)}
            />
          </label>
          <label className="hint">
            assetOut
            <input
              value={assetOut}
              onChange={(e) => setAssetOut(e.target.value)}
            />
          </label>
          <label className="hint">
            amount
            <input value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="hint">
            limit
            <input value={limit} onChange={(e) => setLimit(e.target.value)} />
          </label>
          <label className="hint">
            deadline (unix)
            <input
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </label>
          <label className="hint">
            <input
              type="checkbox"
              checked={fromInternal}
              onChange={(e) => setFromInternal(e.target.checked)}
            />
            fromInternalBalance
          </label>
          <label className="hint">
            <input
              type="checkbox"
              checked={toInternal}
              onChange={(e) => setToInternal(e.target.checked)}
            />
            toInternalBalance
          </label>
          <label className="hint">
            msg.value wei (optional)
            <input
              value={valueWei}
              onChange={(e) => setValueWei(e.target.value)}
            />
          </label>
        </>
      ) : (
        <>
          <label className="hint">
            assets (comma-separated)
            <input value={assets} onChange={(e) => setAssets(e.target.value)} />
          </label>
          <label className="hint">
            {op === "join" ? "maxAmountsIn" : "minAmountsOut"}
            <input value={amounts} onChange={(e) => setAmounts(e.target.value)} />
          </label>
          {op === "join" ? (
            <>
              <label className="hint">
                <input
                  type="checkbox"
                  checked={fromInternal}
                  onChange={(e) => setFromInternal(e.target.checked)}
                />
                fromInternalBalance
              </label>
              <label className="hint">
                msg.value wei (optional)
                <input
                  value={valueWei}
                  onChange={(e) => setValueWei(e.target.value)}
                />
              </label>
            </>
          ) : (
            <label className="hint">
              <input
                type="checkbox"
                checked={toInternal}
                onChange={(e) => setToInternal(e.target.checked)}
              />
              toInternalBalance
            </label>
          )}
        </>
      )}
      <button type="button" className="nodrag" onClick={() => arm()}>
        Preview plan
      </button>
    </details>
  );
}