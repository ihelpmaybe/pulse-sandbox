/** Liquid Loans Stability Pool — USDL deposit / withdraw (PLS + LOAN earn). */
import { useCallback, useEffect, useRef, useState } from "react";
import { type Address } from "viem";
import { fetchLlSpDepositorFace } from "../chain/liquidLoansReads";
import {
  LL_CONTRACTS,
  prepareLlSpClaimPlsGain,
  prepareLlSpDeposit,
  prepareLlSpWithdraw,
} from "../chain/liquidLoans";
import { fetchLlHintsForSpPlsGain } from "../chain/liquidLoansHints";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type SpOp = "deposit" | "withdraw" | "claimPls";

export function LiquidLoansStabilityFold() {
  const flow = useClearSignFlow();
  const cancelFlow = flow.cancel;
  const { rpcUrl, address, chainId } = useDesk();
  const [op, setOp] = useState<SpOp>("deposit");
  const [usdl, setUsdl] = useState("1000");
  const [hintLine, setHintLine] = useState<string | null>(null);
  const [readErr, setReadErr] = useState<string | null>(null);
  const [spFace, setSpFace] = useState<string | null>(null);
  const [spFaceErr, setSpFaceErr] = useState<string | null>(null);
  const [arming, setArming] = useState(false);

  const mountedRef = useRef(true);
  const armEpochRef = useRef(0);
  const prevRpcRef = useRef(rpcUrl);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      armEpochRef.current += 1;
    };
  }, []);

  useEffect(() => {
    armEpochRef.current += 1;
    setHintLine(null);
    setReadErr(null);
    setArming(false);
    if (prevRpcRef.current !== rpcUrl) {
      prevRpcRef.current = rpcUrl;
      cancelFlow();
    }
  }, [address, chainId, rpcUrl, cancelFlow]);

  useEffect(() => {
    setSpFace(null);
    setSpFaceErr(null);
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) return;
    const rpc = rpcUrl.trim() || DEFAULT_RPC_URL;
    let cancel = false;
    void fetchLlSpDepositorFace(rpc, address as Address)
      .then((r) => {
        if (cancel) return;
        if (r.ok) {
          setSpFace(r.face);
          setSpFaceErr(null);
        } else {
          setSpFace(null);
          setSpFaceErr(r.error);
        }
      })
      .catch(() => {
        if (!cancel) setSpFaceErr("SP read failed. Check the desk RPC.");
      });
    return () => {
      cancel = true;
    };
  }, [address, rpcUrl]);

  const invalidateDraft = useCallback(() => {
    if (flow.phase === "signing") return;
    armEpochRef.current += 1;
    setArming(false);
    setHintLine(null);
    setReadErr(null);
    cancelFlow();
  }, [cancelFlow, flow.phase]);

  const arm = useCallback(async () => {
    if (flow.phase === "signing") return;
    flow.setError("");
    setHintLine(null);
    setReadErr(null);

    if (op === "claimPls") {
      if (!/^0x[a-fA-F0-9]{40}$/.test(address ?? "")) {
        flow.setError("Desk address required to claim SP PLS gain");
        return;
      }
      const epoch = ++armEpochRef.current;
      setArming(true);
      try {
        const rpc = rpcUrl.trim() || DEFAULT_RPC_URL;
        const borrower = address as Address;
        let upperHint: Address | undefined;
        let lowerHint: Address | undefined;
        try {
          const hres = await fetchLlHintsForSpPlsGain(rpc, borrower);
          if (!mountedRef.current || armEpochRef.current !== epoch) return;
          if (hres.ok) {
            upperHint = hres.hints.upperHint;
            lowerHint = hres.hints.lowerHint;
            setHintLine(
              `PLS gain → vault · NICR ${hres.hints.nicr.toString().slice(0, 8)}…`,
            );
          } else {
            setReadErr(`SP claim hints · ${hres.error} · arming with 0x0 hints`);
          }
        } catch (e) {
          if (!mountedRef.current || armEpochRef.current !== epoch) return;
          const msg = e instanceof Error ? e.message : String(e);
          setReadErr(`SP claim hints · RPC failed · ${msg} · arming with 0x0 hints`);
        }
        if (!mountedRef.current || armEpochRef.current !== epoch) return;
        const plan = prepareLlSpClaimPlsGain({ upperHint, lowerHint });
        if (plan && "error" in plan) {
          flow.setError(String(plan.error));
          return;
        }
        flow.arm(plan);
      } catch (e) {
        if (!mountedRef.current || armEpochRef.current !== epoch) return;
        flow.setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (mountedRef.current && armEpochRef.current === epoch) {
          setArming(false);
        }
      }
      return;
    }

    const plan =
      op === "deposit"
        ? prepareLlSpDeposit({ amountUsdl: usdl })
        : prepareLlSpWithdraw({ amountUsdl: usdl });
    if (plan && "error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [address, flow, op, rpcUrl, usdl]);

  const signing = flow.phase === "signing";

  return (
    <details className="liquid-loans-sp nodrag">
      <summary>Stability Pool · PLS/LOAN earn</summary>
      <div className="hint law">
        SP {LL_CONTRACTS.stabilityPool.slice(0, 8)}… · deposit USDL · earn on
        liquidations
      </div>
      {spFace ? <div className="hint addr-live">{spFace}</div> : null}
      {spFaceErr ? <div className="hint warn">SP read · {spFaceErr}</div> : null}
      {readErr ? <div className="hint warn">{readErr}</div> : null}
      {hintLine ? <div className="hint addr-live">{hintLine}</div> : null}
      <div className="nine-mm-lp-grid">
        <label className="hint">
          Op
          <select
            value={op}
            disabled={signing}
            onChange={(e) => {
              setOp(e.target.value as SpOp);
              invalidateDraft();
            }}
          >
            <option value="deposit">Deposit USDL</option>
            <option value="withdraw">Withdraw USDL</option>
            <option value="claimPls">Claim PLS gain → vault</option>
          </select>
        </label>
        {op !== "claimPls" ? (
          <label className="hint">
            USDL
            <input
              value={usdl}
              disabled={signing}
              onChange={(e) => {
                setUsdl(e.target.value);
                invalidateDraft();
              }}
            />
          </label>
        ) : null}
      </div>
      <button type="button" onClick={() => void arm()} disabled={arming || signing}>
        {arming ? "Reading hints…" : "Preview SP"}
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
              disabled={!flow.canBroadcast || signing}
              onClick={(event) => void flow.confirm(event.nativeEvent)}
            >
              {signing
                ? flow.signingFace ?? "Signing…"
                : "Confirm"}
            </button>
            <button type="button" disabled={signing} onClick={flow.cancel}>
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