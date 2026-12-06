/** POWERCITY TroveManager — liquidate underwater troves. */
import { useCallback, useState } from "react";
import {
  type PowercityCdpProduct,
  powercityProduct,
} from "../chain/powercityCdp";
import {
  preparePcLiquidate,
  preparePcLiquidateTroves,
} from "../chain/powercityLiquidate";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type LiqOp = "one" | "batch";

type Props = { product: PowercityCdpProduct };

export function PowercityLiquidateFold({ product }: Props) {
  const flow = useClearSignFlow();
  const pc = powercityProduct(product);
  const [op, setOp] = useState<LiqOp>("one");
  const [borrower, setBorrower] = useState("");
  const [batchN, setBatchN] = useState("1");

  const arm = useCallback(() => {
    flow.setError("");
    const plan =
      op === "one"
        ? preparePcLiquidate({ product, borrower })
        : preparePcLiquidateTroves({ product, count: batchN });
    if (plan && "error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [batchN, borrower, flow, op, product]);

  return (
    <details className="powercity-liquidate nodrag">
      <summary>TroveManager · liquidate</summary>
      <div className="hint law">
        TroveManager {pc.troveManager} · permissionless liquidate when ICR
        &lt; MCR
      </div>
      <label className="hint">
        Op
        <select value={op} onChange={(e) => setOp(e.target.value as LiqOp)}>
          <option value="one">liquidate(borrower)</option>
          <option value="batch">liquidateTroves(n)</option>
        </select>
      </label>
      {op === "one" ? (
        <label className="hint">
          Borrower
          <input
            value={borrower}
            onChange={(e) => setBorrower(e.target.value)}
            placeholder="0x…"
          />
        </label>
      ) : (
        <label className="hint">
          Trove count n
          <input value={batchN} onChange={(e) => setBatchN(e.target.value)} />
        </label>
      )}
      <button type="button" onClick={arm}>
        Preview liquidate
      </button>
      {op === "one" && borrower.trim() && flow.preview ? (
        <div className="hint addr-live">Borrower on sign · {borrower.trim()}</div>
      ) : null}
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
    </details>
  );
}