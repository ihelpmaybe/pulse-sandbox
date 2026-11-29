/** POWERCITY EARN / FLEX — BorrowerOperations clear-sign (≠ Liquid Loans). */
import { useCallback, useState } from "react";
import {
  type PowercityCdpProduct,
  PC_EARN,
  PC_FLEX,
  preparePcAddColl,
  preparePcCloseTrove,
  preparePcOpenTrove,
  preparePcRepayStable,
  preparePcWithdrawStable,
} from "../chain/powercityCdp";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { PowercityLiquidateFold } from "./PowercityLiquidateFold";
import { PowercityStabilityFold } from "./PowercityStabilityFold";

type Op = "open" | "add" | "draw" | "repay" | "close";

export function PowercityCdpPanel() {
  const flow = useClearSignFlow();
  const [product, setProduct] = useState<PowercityCdpProduct>("earn");
  const [op, setOp] = useState<Op>("open");
  const [coll, setColl] = useState("100000");
  const [stable, setStable] = useState("2000");

  const pc = product === "earn" ? PC_EARN : PC_FLEX;

  const arm = useCallback(() => {
    let plan;
    if (op === "open") {
      plan = preparePcOpenTrove({
        product,
        collHuman: coll,
        borrowStable: stable,
      });
    } else if (op === "add") {
      plan = preparePcAddColl({ product, collHuman: coll });
    } else if (op === "draw") {
      plan = preparePcWithdrawStable({ product, amountStable: stable });
    } else if (op === "repay") {
      plan = preparePcRepayStable({ product, amountStable: stable });
    } else {
      plan = preparePcCloseTrove(product);
    }
    if (plan && "error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [coll, flow, op, product, stable]);

  return (
    <div className="powercity-cdp nodrag">
      <div className="venue-picks nodrag">
        <button
          type="button"
          className={product === "earn" ? "selected" : ""}
          onClick={() => setProduct("earn")}
        >
          EARN · PLSX→PXDC
        </button>
        <button
          type="button"
          className={product === "flex" ? "selected" : ""}
          onClick={() => setProduct("flex")}
        >
          FLEX · HEX→HEXDC
        </button>
      </div>
      <div className="hint law">
        BorrowerOps {pc.borrowerOperations.slice(0, 10)}… · hints = 0 · ≠ USDL
        Liquid Loans
      </div>
      <label className="hint">
        Op
        <select value={op} onChange={(e) => setOp(e.target.value as Op)}>
          <option value="open">Open trove</option>
          <option value="add">Add collateral</option>
          <option value="draw">Draw stable</option>
          <option value="repay">Repay stable</option>
          <option value="close">Close trove</option>
        </select>
      </label>
      {op === "open" || op === "add" ? (
        <label className="hint">
          {pc.collateralSymbol} collateral
          <input value={coll} onChange={(e) => setColl(e.target.value)} />
        </label>
      ) : null}
      {op === "open" || op === "draw" || op === "repay" ? (
        <label className="hint">
          {pc.stableSymbol}
          <input value={stable} onChange={(e) => setStable(e.target.value)} />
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
              {flow.phase === "signing" ? "Signing…" : "Confirm"}
            </button>
            <button type="button" onClick={flow.cancel}>
              Cancel
            </button>
          </div>
        </>
      ) : null}
      {flow.error ? <div className="hint law">{flow.error}</div> : null}
      <PowercityStabilityFold product={product} />
      <PowercityLiquidateFold product={product} />
      <a
        className="hint nodrag"
        href={pc.door}
        target="_blank"
        rel="noreferrer"
      >
        Open {pc.label} site
      </a>
    </div>
  );
}