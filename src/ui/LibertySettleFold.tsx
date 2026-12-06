/** Liberty — arm clear-sign from last quote settle blob or raw paste. */
import { useCallback, useState } from "react";
import {
  LIBERTY_PULSE_USDC_ROUTER,
  libertySettleChainLabel,
  prepareLibertySettleFromQuote,
  prepareLibertySettleRaw,
  type LibertyQuoteSettle,
} from "../chain/libertySettle";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type Props = {
  settle: LibertyQuoteSettle | null | undefined;
};

export function LibertySettleFold({ settle }: Props) {
  const flow = useClearSignFlow();
  const [routerTo, setRouterTo] = useState("");
  const [calldata, setCalldata] = useState("");
  const [valueWei, setValueWei] = useState("0");
  const [approvalToken, setApprovalToken] = useState("");
  const [approvalCalldata, setApprovalCalldata] = useState("");
  const [srcChain, setSrcChain] = useState("8453");

  const armFromQuote = useCallback(() => {
    if (!settle) {
      flow.setError("Quote first — settle blob missing");
      return;
    }
    const plan = prepareLibertySettleFromQuote(settle);
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [flow, settle]);

  const armRaw = useCallback(() => {
    const plan = prepareLibertySettleRaw({
      routerTo: routerTo || settle?.routerTo || "",
      calldata,
      valueWei,
      approvalToken: approvalToken || undefined,
      approvalCalldata: approvalCalldata || undefined,
      srcChain: Number(srcChain) || undefined,
    });
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [
    approvalCalldata,
    approvalToken,
    calldata,
    flow,
    routerTo,
    settle?.routerTo,
    srcChain,
    valueWei,
  ]);

  const signChain = settle
    ? libertySettleChainLabel(settle.srcChain)
    : "source chain";

  return (
    <details className="liberty-settle-fold nodrag">
      <summary>Settle · quote calldata</summary>
      <div className="hint warn fine">
        Routers unverified on scan — sign on <strong>{signChain}</strong>, not
        Pulse.
      </div>
      {settle ? (
        <div className="title-row" style={{ gap: 6, alignItems: "center" }}>
          <span className="hint fine">
            {libertySettleChainLabel(settle.srcChain)} →{" "}
            {libertySettleChainLabel(settle.dstChain)} · router{" "}
            {settle.routerTo.slice(0, 8)}…
            {settle.approval ? " · +approve" : ""}
          </span>
          <button type="button" className="nodrag primary" onClick={armFromQuote}>
            Arm quote plan
          </button>
        </div>
      ) : (
        <div className="hint fine">Run Quote above to capture methodParameters.</div>
      )}
      <details className="nodrag" style={{ marginTop: 4 }}>
        <summary className="hint fine">Raw paste</summary>
        <div className="hint fine">
          Pulse USDC router {LIBERTY_PULSE_USDC_ROUTER.slice(0, 8)}… — scan
          unverified
        </div>
        <div className="cs-fold-grid nodrag">
          <label>
            router
            <input
              value={routerTo}
              placeholder={settle?.routerTo ?? "0x…"}
              onChange={(e) => setRouterTo(e.target.value)}
            />
          </label>
          <label>
            value wei
            <input value={valueWei} onChange={(e) => setValueWei(e.target.value)} />
          </label>
          <label>
            srcChain
            <input value={srcChain} onChange={(e) => setSrcChain(e.target.value)} />
          </label>
          <label>
            approval token
            <input
              value={approvalToken}
              onChange={(e) => setApprovalToken(e.target.value)}
            />
          </label>
          <label style={{ gridColumn: "1 / -1" }}>
            calldata
            <input
              value={calldata}
              onChange={(e) => setCalldata(e.target.value)}
              placeholder="0x…"
            />
          </label>
          <label style={{ gridColumn: "1 / -1" }}>
            approval calldata
            <input
              value={approvalCalldata}
              onChange={(e) => setApprovalCalldata(e.target.value)}
            />
          </label>
        </div>
        <button type="button" className="nodrag" onClick={armRaw}>
          Arm raw plan
        </button>
      </details>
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