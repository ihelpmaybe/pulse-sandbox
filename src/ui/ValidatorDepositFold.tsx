/**
 * Validator deposit — paste launchpad fields, prepare-only clear-sign.
 * Folded on PulseChain network node.
 */
import { useCallback, useState } from "react";
import {
  VALIDATOR_DEPOSIT_CONTRACT,
  VALIDATOR_DEPOSIT_PLS,
  prepareValidatorDeposit,
} from "../chain/validatorDeposit";
import { formatEther } from "viem";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

export function ValidatorDepositFold() {
  const flow = useClearSignFlow();
  const [open, setOpen] = useState(false);
  const [pubkey, setPubkey] = useState("");
  const [withdrawalCredentials, setWithdrawalCredentials] = useState("");
  const [signature, setSignature] = useState("");
  const [depositDataRoot, setDepositDataRoot] = useState("");
  const [valuePls, setValuePls] = useState("32000000");

  const arm = useCallback(() => {
    const plan = prepareValidatorDeposit({
      pubkey,
      withdrawalCredentials,
      signature,
      depositDataRoot,
      valuePls,
    });
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [
    depositDataRoot,
    flow,
    pubkey,
    signature,
    valuePls,
    withdrawalCredentials,
  ]);

  return (
    <div className="net-validator nodrag">
      <button
        type="button"
        className="nodrag"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "▾" : "▸"} Validator deposit (prepare)
      </button>
      {open ? (
        <>
          <div className="hint law">
            {VALIDATOR_DEPOSIT_CONTRACT.slice(0, 10)}… · default{" "}
            {formatEther(VALIDATOR_DEPOSIT_PLS)} PLS · paste from launchpad
          </div>
          <label className="hint">
            pubkey (bytes hex)
            <textarea
              rows={2}
              value={pubkey}
              onChange={(e) => setPubkey(e.target.value)}
            />
          </label>
          <label className="hint">
            withdrawal_credentials
            <textarea
              rows={2}
              value={withdrawalCredentials}
              onChange={(e) => setWithdrawalCredentials(e.target.value)}
            />
          </label>
          <label className="hint">
            signature
            <textarea
              rows={2}
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
            />
          </label>
          <label className="hint">
            deposit_data_root (bytes32)
            <input
              value={depositDataRoot}
              onChange={(e) => setDepositDataRoot(e.target.value)}
            />
          </label>
          <label className="hint">
            value PLS
            <input value={valuePls} onChange={(e) => setValuePls(e.target.value)} />
          </label>
          <button type="button" onClick={arm}>
            Preview deposit
          </button>
          {flow.preview ? (
            <>
              <ClearSignTxSummary
                lines={flow.preview}
                addressSource={flow.addressSource}
                footer={flow.hint}
              />
              {!flow.canBroadcast ? (
                <div className="hint law">{flow.hint}</div>
              ) : null}
              <div className="title-row" style={{ gap: 6 }}>
                <button
                  type="button"
                  disabled={!flow.canBroadcast || flow.phase === "signing"}
                  title={
                    !flow.canBroadcast ? flow.hint ?? undefined : undefined
                  }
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
        </>
      ) : null}
    </div>
  );
}