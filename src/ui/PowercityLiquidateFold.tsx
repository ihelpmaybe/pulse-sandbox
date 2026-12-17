/** POWERCITY TroveManager — liquidate underwater troves. */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  type PowercityCdpProduct,
  powercityProduct,
} from "../chain/powercityCdp";
import {
  preparePcLiquidate,
  preparePcLiquidateTroves,
} from "../chain/powercityLiquidate";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type LiqOp = "one" | "batch";

type Props = { product: PowercityCdpProduct };

export function PowercityLiquidateFold({ product }: Props) {
  const { rpcUrl } = useDesk();
  const flow = useClearSignFlow();
  const cancelFlow = flow.cancel;
  const pc = powercityProduct(product);
  const [op, setOp] = useState<LiqOp>("one");
  const [borrower, setBorrower] = useState("");
  const [batchN, setBatchN] = useState("1");
  const prevContextRef = useRef({ rpcUrl, product });

  useEffect(() => {
    if (
      prevContextRef.current.rpcUrl === rpcUrl &&
      prevContextRef.current.product === product
    ) {
      return;
    }
    prevContextRef.current = { rpcUrl, product };
    cancelFlow();
  }, [rpcUrl, product, cancelFlow]);

  const arm = useCallback(() => {
    if (flow.phase === "signing") return;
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

  const signing = flow.phase === "signing";

  return (
    <details className="powercity-liquidate nodrag">
      <summary>TroveManager · liquidate</summary>
      <div className="hint law">
        TroveManager {pc.troveManager} · permissionless liquidate when ICR
        &lt; MCR
      </div>
      <label className="hint">
        Op
        <select
          value={op}
          disabled={signing}
          onChange={(e) => {
            if (!signing) cancelFlow();
            setOp(e.target.value as LiqOp);
          }}
        >
          <option value="one">liquidate(borrower)</option>
          <option value="batch">liquidateTroves(n)</option>
        </select>
      </label>
      {op === "one" ? (
        <label className="hint">
          Borrower
          <input
            value={borrower}
            disabled={signing}
            onChange={(e) => {
              if (!signing) cancelFlow();
              setBorrower(e.target.value);
            }}
            placeholder="0x…"
          />
        </label>
      ) : (
        <label className="hint">
          Trove count n
          <input
            value={batchN}
            disabled={signing}
            onChange={(e) => {
              if (!signing) cancelFlow();
              setBatchN(e.target.value);
            }}
          />
        </label>
      )}
      <button type="button" disabled={signing} onClick={arm}>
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
    </details>
  );
}