/** PulseX MasterChef INC farms — clear-sign on Action Kit. */
import { useCallback, useEffect, useState } from "react";
import type { Address } from "viem";
import {
  readPulsexFarmPoolCatalog,
  type PulsexFarmPoolRow,
} from "../chain/pulsexFarmRead";
import {
  prepareFarmDeposit,
  prepareFarmEmergency,
  prepareFarmWithdraw,
  PULSEX_MASTERCHEF,
} from "../chain/pulsexFarm";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type FarmOp = "deposit" | "harvest" | "withdraw" | "emergency";

export function PulseXFarmPanel({
  defaultLpToken,
}: {
  /** From open v2 pair when parent LP panel has a pool. */
  defaultLpToken?: string | null;
}) {
  const flow = useClearSignFlow();
  const { rpcUrl } = useDesk();
  const [op, setOp] = useState<FarmOp>("deposit");
  const [pid, setPid] = useState("0");
  const [amount, setAmount] = useState("");
  const [lpToken, setLpToken] = useState(defaultLpToken ?? "");
  const [pools, setPools] = useState<PulsexFarmPoolRow[] | null>(null);
  const [catalogErr, setCatalogErr] = useState<string | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);

  useEffect(() => {
    if (defaultLpToken && /^0x[a-fA-F0-9]{40}$/i.test(defaultLpToken)) {
      setLpToken((cur) => (cur.trim() ? cur : defaultLpToken));
    }
  }, [defaultLpToken]);

  useEffect(() => {
    const rpc = rpcUrl.trim() || DEFAULT_RPC_URL;
    let cancelled = false;
    setCatalogLoading(true);
    setCatalogErr(null);
    void readPulsexFarmPoolCatalog(rpc).then((res) => {
      if (cancelled) return;
      setCatalogLoading(false);
      if (res.ok) {
        setPools(res.pools);
        return;
      }
      setPools(null);
      setCatalogErr(res.error);
    });
    return () => {
      cancelled = true;
    };
  }, [rpcUrl]);

  const pickPool = useCallback((row: PulsexFarmPoolRow) => {
    setPid(String(row.pid));
    setLpToken(row.lpToken);
  }, []);

  const arm = useCallback(() => {
    let plan;
    if (op === "deposit" || op === "harvest") {
      if (!/^0x[a-fA-F0-9]{40}$/.test(lpToken.trim()) && op === "deposit") {
        flow.setError("LP token address required for deposit");
        return;
      }
      const pool = pools?.find(row => row.pid === Number(pid));
      if (op === "deposit" && pool && pool.lpToken.toLowerCase() !== lpToken.trim().toLowerCase()) {
        flow.setError(`Pool ${pool.pid} uses LP token ${pool.lpToken}. Select that pool to update the approval.`);
        return;
      }
      plan = prepareFarmDeposit({
        pid,
        lpToken: (lpToken.trim() ||
          "0x0000000000000000000000000000000000000000") as Address,
        amountLp: op === "harvest" ? "0" : amount,
      });
    } else if (op === "withdraw") {
      plan = prepareFarmWithdraw({ pid, amountLp: amount });
    } else {
      plan = prepareFarmEmergency({ pid });
    }
    if (plan && "error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [amount, flow, lpToken, op, pid, pools]);

  return (
    <details className="pulsex-farm nodrag" open>
      <summary>INC farm (MasterChef)</summary>
      <div className="hint law">
        Chef {PULSEX_MASTERCHEF.slice(0, 10)}… · pools from chain poolInfo
      </div>
      {catalogLoading ? (
        <div className="hint">loading farm pools…</div>
      ) : catalogErr ? (
        <div className="hint warn">{catalogErr}</div>
      ) : pools && pools.length > 0 ? (
        <div
          className="nine-mm-extras-grid pulsex-farm-catalog"
          role="list"
          aria-label="MasterChef pools"
        >
          {pools.map((row) => (
            <button
              key={row.pid}
              type="button"
              className={`nodrag${String(row.pid) === pid ? " primary" : ""}`}
              onClick={() => pickPool(row)}
              title={row.lpToken}
            >
              <span className="hint" style={{ display: "block", margin: 0 }}>
                pid {row.pid}
              </span>
              <span style={{ fontSize: "0.85em" }}>{row.label}</span>
            </button>
          ))}
        </div>
      ) : null}
      <label className="hint">
        Op
        <select value={op} onChange={(e) => setOp(e.target.value as FarmOp)}>
          <option value="deposit">Deposit LP</option>
          <option value="harvest">Harvest (deposit 0)</option>
          <option value="withdraw">Withdraw</option>
          <option value="emergency">Emergency withdraw</option>
        </select>
      </label>
      <label className="hint">
        Pool id
        <input value={pid} onChange={(e) => setPid(e.target.value)} />
      </label>
      {op === "deposit" ? (
        <label className="hint">
          LP token
          <input
            value={lpToken}
            onChange={(e) => setLpToken(e.target.value)}
            placeholder={defaultLpToken || "0x pair…"}
            spellCheck={false}
          />
        </label>
      ) : null}
      {op === "deposit" || op === "withdraw" ? (
        <label className="hint">
          LP amount
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.0"
          />
        </label>
      ) : null}
      <button type="button" onClick={arm}>
        Preview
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
              disabled={!flow.canBroadcast || flow.phase === "signing"}
              onClick={() => void flow.confirm()}
            >
              {flow.phase === "signing"
                ? flow.signingFace ?? "Signing…"
                : "Confirm"}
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
  );
}
