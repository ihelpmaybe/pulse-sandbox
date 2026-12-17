/** Icosa — ICSA/HDRN stake clear-sign (Blockscout verified). */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Address } from "viem";
import {
  fetchIcosaStakeFace,
  ICOSA_CONTRACT,
  ICOSA_WRITES,
  prepareIcosaHdrnStakeAddCapital,
  prepareIcosaHdrnStakeEnd,
  prepareIcosaHdrnStakeStart,
  prepareIcosaStakeAddCapital,
  prepareIcosaStakeEnd,
  prepareIcosaStakeStart,
} from "../chain/icosa";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { TxRiskStrip } from "./TxRiskStrip";
import { publishOnChainReality } from "../modules/reality";

type TokenLane = "icsa" | "hdrn";
type StakeOp = "start" | "add" | "end";

export function IcosaFold() {
  const flow = useClearSignFlow();
  const cancelFlow = flow.cancel;
  const { address, rpcUrl } = useDesk();
  const [lane, setLane] = useState<TokenLane>("icsa");
  const [op, setOp] = useState<StakeOp>("start");
  const [amount, setAmount] = useState("");
  const [stakeLine, setStakeLine] = useState<string | null>(null);
  const [stakeErr, setStakeErr] = useState<string | null>(null);
  const prevRpcRef = useRef(rpcUrl);

  const amountPlaceholder = useMemo(
    () => (lane === "icsa" ? "ICSA (18 dec)" : "HDRN (18 dec)"),
    [lane],
  );

  useEffect(() => {
    if (prevRpcRef.current === rpcUrl) return;
    prevRpcRef.current = rpcUrl;
    cancelFlow();
  }, [rpcUrl, cancelFlow]);

  useEffect(() => {
    setStakeLine(null);
    setStakeErr(null);
    publishOnChainReality("hex-icosa", false);
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) return;
    let cancel = false;
    void fetchIcosaStakeFace(rpcUrl, address as Address, lane)
      .then((r) => {
        if (cancel) return;
        publishOnChainReality("hex-icosa", r.ok);
        if (!r.ok) {
          setStakeLine(null);
          setStakeErr(r.error);
          return;
        }
        setStakeErr(null);
        setStakeLine(r.none ? "none" : r.line);
      })
      .catch(() => {
        if (cancel) return;
        publishOnChainReality("hex-icosa", false);
        setStakeErr("Stake read failed. Check the desk RPC.");
      });
    return () => {
      cancel = true;
    };
  }, [address, lane, rpcUrl]);

  const arm = useCallback(() => {
    if (flow.phase === "signing") return;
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
          plan = prepareIcosaStakeEnd({
            face: stakeLine && stakeLine !== "none" ? stakeLine : undefined,
          });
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
          plan = prepareIcosaHdrnStakeEnd({
            face: stakeLine && stakeLine !== "none" ? stakeLine : undefined,
          });
          break;
      }
    }
    if (!plan || "error" in plan) {
      flow.setError(plan && "error" in plan ? plan.error : "no plan");
      return;
    }
    flow.arm(plan);
  }, [amount, flow, lane, op, stakeLine]);

  const needsAmount = op !== "end";
  const signing = flow.phase === "signing";

  return (
    <details className="icosa-fold nodrag" open>
      <summary>Icosa ICSA / HDRN stake</summary>
      <div className="hint law">
        {ICOSA_CONTRACT.slice(0, 10)}… · W{" "}
        {ICOSA_WRITES.slice(0, 6).join(", ")}
      </div>
      {stakeErr ? (
        <div className="hint warn">Stake read failed · {stakeErr}</div>
      ) : stakeLine === "none" ? (
        <div className="hint">Stake · none</div>
      ) : stakeLine ? (
        <div className="hint addr-live">Stake · {stakeLine}</div>
      ) : address ? (
        <div className="hint">Stake · reading…</div>
      ) : (
        <div className="hint">Stake · connect to read amount / end</div>
      )}
      <div className="cs-fold-grid nodrag">
        <label>
          Token
          <select
            value={lane}
            disabled={signing}
            onChange={(e) => {
              if (!signing) cancelFlow();
              setLane(e.target.value as TokenLane);
            }}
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
            disabled={signing}
            onChange={(e) => {
              if (!signing) cancelFlow();
              setOp(e.target.value as StakeOp);
            }}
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
              disabled={signing}
              onChange={(e) => {
                if (!signing) cancelFlow();
                setAmount(e.target.value);
              }}
              placeholder={amountPlaceholder}
            />
          </label>
        ) : null}
      </div>
      <button
        type="button"
        className="nodrag"
        disabled={signing}
        onClick={() => arm()}
      >
        Preview plan
      </button>
      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <TxRiskStrip
            tokenAddress={ICOSA_CONTRACT}
            amountHuman={op === "end" ? null : amount}
            fromAddress={address}
            trustedAddresses={[ICOSA_CONTRACT]}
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
