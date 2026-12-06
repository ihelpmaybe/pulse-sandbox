/** ProveX — EscrowV2/OrchestratorV2 clear-sign (@provex/abis) + raw paste. */
import { useCallback, useState } from "react";
import { PROVEX_PULSE_USDC } from "../modules/provex";
import { PROVEX_ORCHESTRATOR } from "../chain/provexFees";
import {
  PROVEX_ABI_PIN,
  PROVEX_DISPUTE_NOTE,
  PROVEX_ESCROW_BLOCKER,
  PROVEX_ESCROW_V2,
  provexEscrowWriteSummary,
  provexOrchestratorWriteSummary,
  prepareProveXAddFunds,
  prepareProveXCancelIntent,
  prepareProveXCreateDeposit,
  prepareProveXEscrowRaw,
  prepareProveXReleaseFunds,
} from "../chain/provexEscrow";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type KitOp = "create" | "fund" | "release" | "cancel" | "raw";
type RawTarget = "orchestrator" | "escrow" | "custom";

export function ProveXEscrowFold() {
  const flow = useClearSignFlow();
  const [op, setOp] = useState<KitOp>("release");

  const [token, setToken] = useState(PROVEX_PULSE_USDC);
  const [amount, setAmount] = useState("");
  const [minIntent, setMinIntent] = useState("");
  const [maxIntent, setMaxIntent] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [intentGatingService, setIntentGatingService] = useState("");
  const [payeeDetails, setPayeeDetails] = useState("");
  const [gatingData, setGatingData] = useState("0x");
  const [currencyCode, setCurrencyCode] = useState("");
  const [minConversionRate, setMinConversionRate] = useState("");
  const [retainOnEmpty, setRetainOnEmpty] = useState("false");

  const [depositId, setDepositId] = useState("");
  const [fundAmount, setFundAmount] = useState("");
  const [intentHash, setIntentHash] = useState("");

  const [target, setTarget] = useState<RawTarget>("orchestrator");
  const [customTo, setCustomTo] = useState("");
  const [calldata, setCalldata] = useState("");
  const [valueWei, setValueWei] = useState("0");

  const arm = useCallback(() => {
    let plan;
    if (op === "create") {
      plan = prepareProveXCreateDeposit({
        token,
        amount,
        minIntentAmount: minIntent,
        maxIntentAmount: maxIntent,
        paymentMethod,
        intentGatingService,
        payeeDetails,
        gatingData,
        currencyCode,
        minConversionRate,
        retainOnEmpty,
      });
    } else if (op === "fund") {
      plan = prepareProveXAddFunds({
        depositId,
        amount: fundAmount,
        token,
      });
    } else if (op === "release") {
      plan = prepareProveXReleaseFunds({ intentHash });
    } else if (op === "cancel") {
      plan = prepareProveXCancelIntent({ intentHash });
    } else {
      plan = prepareProveXEscrowRaw({
        target,
        customTo,
        calldata,
        valueWei,
      });
    }
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [
    amount,
    calldata,
    currencyCode,
    customTo,
    depositId,
    flow,
    fundAmount,
    gatingData,
    intentGatingService,
    intentHash,
    maxIntent,
    minConversionRate,
    minIntent,
    op,
    payeeDetails,
    paymentMethod,
    retainOnEmpty,
    target,
    token,
    valueWei,
  ]);

  return (
    <details className="provex-escrow-fold nodrag">
      <summary>Escrow clear-sign</summary>
      <div className="hint warn fine">{PROVEX_ESCROW_BLOCKER}</div>
      <div className="hint fine">
        Escrow {PROVEX_ESCROW_V2.slice(0, 8)}… · Orch {PROVEX_ORCHESTRATOR.slice(0, 8)}… ·{" "}
        {PROVEX_ABI_PIN}
      </div>
      <div className="hint fine">
        W escrow: {provexEscrowWriteSummary()} · orch:{" "}
        {provexOrchestratorWriteSummary()}
      </div>
      <div className="cs-fold-grid nodrag">
        <label>
          Op
          <select value={op} onChange={(e) => setOp(e.target.value as KitOp)}>
            <option value="create">createDeposit</option>
            <option value="fund">addFunds</option>
            <option value="release">releaseFundsToPayer</option>
            <option value="cancel">cancelIntent</option>
            <option value="raw">raw paste</option>
          </select>
        </label>

        {op === "create" ? (
          <>
            <label>
              token
              <input value={token} onChange={(e) => setToken(e.target.value)} />
            </label>
            <label>
              amount (wei)
              <input value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
            <label>
              min intent
              <input value={minIntent} onChange={(e) => setMinIntent(e.target.value)} />
            </label>
            <label>
              max intent
              <input value={maxIntent} onChange={(e) => setMaxIntent(e.target.value)} />
            </label>
            <label>
              paymentMethod
              <input
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                placeholder="bytes32"
              />
            </label>
            <label>
              intentGatingService
              <input
                value={intentGatingService}
                onChange={(e) => setIntentGatingService(e.target.value)}
              />
            </label>
            <label>
              payeeDetails
              <input
                value={payeeDetails}
                onChange={(e) => setPayeeDetails(e.target.value)}
                placeholder="bytes32"
              />
            </label>
            <label>
              currencyCode
              <input
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value)}
                placeholder="bytes32"
              />
            </label>
            <label>
              minConversionRate
              <input
                value={minConversionRate}
                onChange={(e) => setMinConversionRate(e.target.value)}
              />
            </label>
            <label>
              retainOnEmpty
              <input
                value={retainOnEmpty}
                onChange={(e) => setRetainOnEmpty(e.target.value)}
              />
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              gatingData
              <input
                value={gatingData}
                onChange={(e) => setGatingData(e.target.value)}
              />
            </label>
            <div className="hint fine" style={{ gridColumn: "1 / -1" }}>
              Single payment method — multi-rail deposits: app calldata or raw
              paste.
            </div>
          </>
        ) : null}

        {op === "fund" ? (
          <>
            <label>
              depositId
              <input
                value={depositId}
                onChange={(e) => setDepositId(e.target.value)}
              />
            </label>
            <label>
              amount (wei)
              <input
                value={fundAmount}
                onChange={(e) => setFundAmount(e.target.value)}
              />
            </label>
            <label>
              token
              <input value={token} onChange={(e) => setToken(e.target.value)} />
            </label>
          </>
        ) : null}

        {op === "release" || op === "cancel" ? (
          <>
            {op === "cancel" ? (
              <div className="hint fine" style={{ gridColumn: "1 / -1" }}>
                {PROVEX_DISPUTE_NOTE}
              </div>
            ) : null}
            <label style={{ gridColumn: op === "release" ? undefined : "1 / -1" }}>
              intentHash
              <input
                value={intentHash}
                onChange={(e) => setIntentHash(e.target.value)}
                placeholder="0x… 32 bytes"
              />
            </label>
          </>
        ) : null}

        {op === "raw" ? (
          <>
            <label>
              target
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value as RawTarget)}
              >
                <option value="orchestrator">OrchestratorV2</option>
                <option value="escrow">EscrowV2</option>
                <option value="custom">custom</option>
              </select>
            </label>
            {target === "custom" ? (
              <label>
                to
                <input value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
              </label>
            ) : null}
            <label>
              value wei
              <input value={valueWei} onChange={(e) => setValueWei(e.target.value)} />
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              calldata
              <input value={calldata} onChange={(e) => setCalldata(e.target.value)} />
            </label>
          </>
        ) : null}
      </div>
      <button type="button" className="nodrag" onClick={arm}>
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