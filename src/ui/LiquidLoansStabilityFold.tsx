/** Liquid Loans Stability Pool — USDL deposit / withdraw (PLS + LOAN earn). */
import { useCallback, useEffect, useState } from "react";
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
  const { rpcUrl, address } = useDesk();
  const [op, setOp] = useState<SpOp>("deposit");
  const [usdl, setUsdl] = useState("1000");
  const [hintLine, setHintLine] = useState<string | null>(null);
  const [readErr, setReadErr] = useState<string | null>(null);
  const [spFace, setSpFace] = useState<string | null>(null);
  const [spFaceErr, setSpFaceErr] = useState<string | null>(null);
  const [arming, setArming] = useState(false);

  useEffect(() => {
    setSpFace(null);
    setSpFaceErr(null);
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) return;
    const rpc = rpcUrl.trim() || DEFAULT_RPC_URL;
    let cancel = false;
    void fetchLlSpDepositorFace(rpc, address as Address).then((r) => {
      if (cancel) return;
      if (r.ok) {
        setSpFace(r.face);
        setSpFaceErr(null);
      } else {
        setSpFace(null);
        setSpFaceErr(r.error);
      }
    });
    return () => {
      cancel = true;
    };
  }, [address, rpcUrl]);

  const arm = useCallback(async () => {
    flow.setError("");
    setHintLine(null);
    setReadErr(null);

    if (op === "claimPls") {
      if (!/^0x[a-fA-F0-9]{40}$/.test(address ?? "")) {
        flow.setError("Desk address required to claim SP PLS gain");
        return;
      }
      setArming(true);
      const rpc = rpcUrl.trim() || DEFAULT_RPC_URL;
      const borrower = address as Address;
      let upperHint: Address | undefined;
      let lowerHint: Address | undefined;
      try {
        const hres = await fetchLlHintsForSpPlsGain(rpc, borrower);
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
        const msg = e instanceof Error ? e.message : String(e);
        setReadErr(`SP claim hints · RPC failed · ${msg} · arming with 0x0 hints`);
      }
      const plan = prepareLlSpClaimPlsGain({ upperHint, lowerHint });
      setArming(false);
      flow.arm(plan);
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
          <select value={op} onChange={(e) => setOp(e.target.value as SpOp)}>
            <option value="deposit">Deposit USDL</option>
            <option value="withdraw">Withdraw USDL</option>
            <option value="claimPls">Claim PLS gain → vault</option>
          </select>
        </label>
        {op !== "claimPls" ? (
          <label className="hint">
            USDL
            <input value={usdl} onChange={(e) => setUsdl(e.target.value)} />
          </label>
        ) : null}
      </div>
      <button type="button" onClick={() => void arm()} disabled={arming}>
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
              disabled={!flow.canBroadcast || flow.phase === "signing"}
              onClick={(event) => void flow.confirm(event.nativeEvent)}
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