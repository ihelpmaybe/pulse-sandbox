/** Icosa — ICSA/HDRN stake clear-sign (Blockscout verified). */
import { useCallback, useMemo, useState } from "react";
import {
  ICOSA_CONTRACT,
  ICOSA_WRITES,
  prepareIcosaHdrnStakeAddCapital,
  prepareIcosaHdrnStakeEnd,
  prepareIcosaHdrnStakeStart,
  prepareIcosaStakeAddCapital,
  prepareIcosaStakeEnd,
  prepareIcosaStakeStart,
} from "../chain/icosa";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type TokenLane = "icsa" | "hdrn";
type StakeOp = "start" | "add" | "end";

export function IcosaFold() {
  const flow = useClearSignFlow();
  const [lane, setLane] = useState<TokenLane>("icsa");
  const [op, setOp] = useState<StakeOp>("start");
  const [amount, setAmount] = useState("");

  const amountPlaceholder = useMemo(
    () => (lane === "icsa" ? "ICSA (18 dec)" : "HDRN (18 dec)"),
    [lane],
  );

  const arm = useCallback(() => {
    let plan;
    if (lane === "icsa") {
      switch (op) {
        case "start":
          plan = prepareIcosaStakeStart({ amountHuman: amount });
          break;
        case "add":
          plan = prepareIcosaStakeAddCapital({ amountHuman: amount });
          break;
        case "end":
          plan = prepareIcosaStakeEnd();
          break;
      }
    } else {
      switch (op) {
        case "start":
          plan = prepareIcosaHdrnStakeStart({ amountHuman: amount });
          break;
        case "add":
          plan = prepareIcosaHdrnStakeAddCapital({ amountHuman: amount });
          break;
        case "end":
          plan = prepareIcosaHdrnStakeEnd();
          break;
      }
    }
    if (!plan || "error" in plan) {
      flow.setError(plan && "error" in plan ? plan.error : "no plan");
      return;
    }
    flow.arm(plan);
  }, [amount, flow, lane, op]);

  const needsAmount = op !== "end";

  return (
    <details className="icosa-fold nodrag" open>
      <summary>Icosa ICSA / HDRN stake</summary>
      <div className="hint law">
        {ICOSA_CONTRACT.slice(0, 10)}… · W{" "}
        {ICOSA_WRITES.slice(0, 6).join(", ")}
      </div>
      <div className="cs-fold-grid nodrag">
        <label>
          Token
          <select
            value={lane}
            onChange={(e) => setLane(e.target.value as TokenLane)}
            className="nodrag"
          >
            <option value="icsa">ICSA</option>
            <option value="hdrn">HDRN</option>
          </select>
        </label>
        <label>
          Op
          <select
            value={op}
            onChange={(e) => setOp(e.target.value as StakeOp)}
            className="nodrag"
          >
            <option value="start">
              {lane === "icsa" ? "icsaStakeStart" : "hdrnStakeStart"}
            </option>
            <option value="add">
              {lane === "icsa" ? "icsaStakeAddCapital" : "hdrnStakeAddCapital"}
            </option>
            <option value="end">
              {lane === "icsa" ? "icsaStakeEnd" : "hdrnStakeEnd"}
            </option>
          </select>
        </label>
        {needsAmount ? (
          <label>
            Amount
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={amountPlaceholder}
            />
          </label>
        ) : null}
      </div>
      <button type="button" className="nodrag" onClick={() => arm()}>
        Preview plan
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
    </details>
  );
}