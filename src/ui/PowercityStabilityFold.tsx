/** POWERCITY Stability Pool — PXDC / HEXDC deposit · withdraw · claim collateral gain. */
import { useCallback, useState } from "react";
import {
  type PowercityCdpProduct,
  powercityProduct,
} from "../chain/powercityCdp";
import {
  preparePcSpClaimCollGain,
  preparePcSpDeposit,
  preparePcSpWithdraw,
} from "../chain/powercitySp";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type SpOp = "deposit" | "withdraw" | "claimColl";

type Props = { product: PowercityCdpProduct };

export function PowercityStabilityFold({ product }: Props) {
  const flow = useClearSignFlow();
  const pc = powercityProduct(product);
  const [op, setOp] = useState<SpOp>("deposit");
  const [stable, setStable] = useState("1000");

  const arm = useCallback(() => {
    flow.setError("");
    let plan;
    if (op === "deposit") {
      plan = preparePcSpDeposit({ product, amountStable: stable });
    } else if (op === "withdraw") {
      plan = preparePcSpWithdraw({ product, amountStable: stable });
    } else {
      plan = preparePcSpClaimCollGain({ product });
    }
    if (plan && "error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [flow, op, product, stable]);

  return (
    <details className="powercity-sp nodrag">
      <summary>
        Stability Pool · {pc.stableSymbol} earn
      </summary>
      <div className="hint law">
        SP {pc.stabilityPool.slice(0, 8)}… · earn on liquidations · hints = 0
      </div>
      <label className="hint">
        Op
        <select value={op} onChange={(e) => setOp(e.target.value as SpOp)}>
          <option value="deposit">Deposit {pc.stableSymbol}</option>
          <option value="withdraw">Withdraw {pc.stableSymbol}</option>
          <option value="claimColl">Claim collateral gain → trove</option>
        </select>
      </label>
      {op !== "claimColl" ? (
        <label className="hint">
          {pc.stableSymbol}
          <input value={stable} onChange={(e) => setStable(e.target.value)} />
        </label>
      ) : null}
      <button type="button" onClick={arm}>
        {op === "deposit"
          ? `Preview deposit ${pc.stableSymbol}`
          : op === "withdraw"
            ? `Preview withdraw ${pc.stableSymbol}`
            : "Preview claim coll gain"}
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
    </details>
  );
}