/** POWERCITY EARN / FLEX — BorrowerOperations clear-sign (≠ Liquid Loans). */
import { useCallback, useEffect, useRef, useState } from "react";
import { formatUnits, type Address } from "viem";
import {
  type PowercityCdpProduct,
  PC_EARN,
  PC_DEFAULT_MAX_FEE,
  PC_FLEX,
  preparePcAddColl,
  preparePcCloseTrove,
  preparePcOpenTrove,
  preparePcRepayStable,
  preparePcWithdrawStable,
} from "../chain/powercityCdp";
import { fetchPcTroveFace } from "../chain/powercityCdpHints";
import { fetchPcSpFaceBalances, type PcSpBalanceRow } from "../chain/powercitySp";
import { useDesk } from "../desk/DeskContext";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { PowercityLiquidateFold } from "./PowercityLiquidateFold";
import { TxRiskStrip } from "./TxRiskStrip";
import { PowercityStabilityFold } from "./PowercityStabilityFold";

type Op = "open" | "add" | "draw" | "repay" | "close";

export function PowercityCdpPanel() {
  const flow = useClearSignFlow();
  const cancelFlow = flow.cancel;
  const { address, rpcUrl } = useDesk();
  const [spRows, setSpRows] = useState<PcSpBalanceRow[]>([]);
  const [spErr, setSpErr] = useState<string | null>(null);
  const [product, setProduct] = useState<PowercityCdpProduct>("earn");
  const [op, setOp] = useState<Op>("open");
  const [coll, setColl] = useState("100000");
  const [stable, setStable] = useState("2000");
  const [troveFace, setTroveFace] = useState<string | null>(null);
  const [troveErr, setTroveErr] = useState<string | null>(null);
  const prevRpcRef = useRef(rpcUrl);

  const pc = product === "earn" ? PC_EARN : PC_FLEX;

  useEffect(() => {
    if (prevRpcRef.current === rpcUrl) return;
    prevRpcRef.current = rpcUrl;
    cancelFlow();
  }, [rpcUrl, cancelFlow]);

  useEffect(() => {
    setTroveFace(null);
    setTroveErr(null);
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return;
    }
    const rpc = rpcUrl.trim() || DEFAULT_RPC_URL;
    let cancel = false;
    void fetchPcTroveFace(rpc, address as Address, product)
      .then((r) => {
        if (cancel) return;
        if ("error" in r) {
          setTroveFace(null);
          setTroveErr(r.error);
          return;
        }
        setTroveErr(null);
        setTroveFace(r.line);
      })
      .catch(() => {
        if (!cancel) setTroveErr("Trove read failed. Check the desk RPC.");
      });
    return () => {
      cancel = true;
    };
  }, [address, rpcUrl, product]);

  useEffect(() => {
    setSpRows([]);
    setSpErr(null);
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return;
    }
    let cancel = false;
    void fetchPcSpFaceBalances(rpcUrl, address as Address)
      .then((r) => {
        if (cancel) return;
        if (!r.ok) {
          setSpRows([]);
          setSpErr(r.error);
          return;
        }
        setSpErr(null);
        setSpRows(r.rows);
      })
      .catch(() => {
        if (!cancel) setSpErr("SP balance read failed. Check the desk RPC.");
      });
    return () => {
      cancel = true;
    };
  }, [address, rpcUrl]);

  const arm = useCallback(() => {
    if (flow.phase === "signing") return;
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

  const signing = flow.phase === "signing";

  return (
    <div className="powercity-cdp nodrag">
      <div className="venue-picks nodrag">
        <button
          type="button"
          className={product === "earn" ? "selected" : ""}
          aria-pressed={product === "earn"}
          disabled={signing}
          onClick={() => {
            if (!signing) cancelFlow();
            setProduct("earn");
          }}
        >
          EARN · PLSX→PXDC
        </button>
        <button
          type="button"
          className={product === "flex" ? "selected" : ""}
          aria-pressed={product === "flex"}
          disabled={signing}
          onClick={() => {
            if (!signing) cancelFlow();
            setProduct("flex");
          }}
        >
          FLEX · pHEX→HEXDC
        </button>
      </div>
      <div className="hint law">
        BorrowerOps {pc.borrowerOperations.slice(0, 10)}…
        {(op === "open" || op === "draw") &&
          ` · Borrowing fee cap ${formatUnits(PC_DEFAULT_MAX_FEE, 16)}%`}
      </div>
      <div className="earn-cdp-face-grid">
        {troveFace ? (
          <div className="earn-cdp-face-card live">{troveFace}</div>
        ) : troveErr ? (
          <div className="earn-cdp-face-card warn">Trove · {troveErr}</div>
        ) : address ? (
          <div className="earn-cdp-face-card">
            Trove · reading {pc.label} ICR…
          </div>
        ) : (
          <div className="earn-cdp-face-card">
            Trove · connect to read coll / debt / ICR
          </div>
        )}
        {spErr ? (
          <div className="earn-cdp-face-card warn">SP balances · {spErr}</div>
        ) : spRows.length === 2 ? (
          spRows.map((row) => (
            <div key={row.product} className="earn-cdp-face-card live">
              {row.label} · {row.amount} {row.symbol}
            </div>
          ))
        ) : address ? (
          <div className="earn-cdp-face-card">SP balances · reading earn / flex…</div>
        ) : (
          <div className="earn-cdp-face-card">
            SP balances · connect to read earn and flex
          </div>
        )}
      </div>
      <label className="hint">
        Operation
        <select
          value={op}
          disabled={signing}
          onChange={(e) => {
            if (!signing) cancelFlow();
            setOp(e.target.value as Op);
          }}
        >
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
          <input
            value={coll}
            disabled={signing}
            onChange={(e) => {
              if (!signing) cancelFlow();
              setColl(e.target.value);
            }}
          />
        </label>
      ) : null}
      {op === "open" || op === "draw" || op === "repay" ? (
        <label className="hint">
          {pc.stableSymbol}
          <input
            value={stable}
            disabled={signing}
            onChange={(e) => {
              if (!signing) cancelFlow();
              setStable(e.target.value);
            }}
          />
        </label>
      ) : null}
      <button type="button" disabled={signing} onClick={arm}>
        Preview {op}
      </button>
      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <TxRiskStrip
            tokenAddress={
              op === "draw" || op === "repay" || op === "close"
                ? pc.stable
                : pc.collateral
            }
            amountHuman={
              op === "open" || op === "add"
                ? coll
                : op === "draw" || op === "repay"
                  ? stable
                  : null
            }
            fromAddress={address}
            trustedAddresses={[pc.borrowerOperations]}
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
      <PowercityStabilityFold key={`stability-${product}`} product={product} />
      <PowercityLiquidateFold key={`liquidate-${product}`} product={product} />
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
