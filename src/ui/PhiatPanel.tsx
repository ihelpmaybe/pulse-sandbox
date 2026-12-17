/** Phiat LendingPool / WETHGateway clear-sign. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatEther, type Address } from "viem";
import {
  fetchPhiatAccount,
  PHIAT_LENDING_POOL,
  PHIAT_WETH_GATEWAY,
  preparePhiatBorrowErc20,
  preparePhiatBorrowPls,
  preparePhiatDepositErc20,
  preparePhiatDepositPls,
  preparePhiatRepayErc20,
  preparePhiatRepayPls,
  preparePhiatWithdrawErc20,
  preparePhiatWithdrawPls,
} from "../chain/phiat";
import { PULSE_COINS } from "../modules/coins";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { PhiatCollateralFold } from "./PhiatCollateralFold";
import { TxRiskStrip } from "./TxRiskStrip";

type Op = "deposit" | "withdraw" | "borrow" | "repay";

const ASSETS = PULSE_COINS.filter(
  (c) =>
    c.id === "pls" ||
    c.id === "wpls" ||
    c.id === "hex" ||
    c.id === "plsx" ||
    c.tags?.includes("bridged"),
).slice(0, 10);

export function PhiatPanel() {
  const { address, rpcUrl } = useDesk();
  const flow = useClearSignFlow();
  const cancelFlow = flow.cancel;
  const [posLine, setPosLine] = useState<string | null>(null);
  const [posErr, setPosErr] = useState<string | null>(null);
  const [op, setOp] = useState<Op>("deposit");
  const [tokenId, setTokenId] = useState("pls");
  const [amount, setAmount] = useState("");
  const prevRpcRef = useRef(rpcUrl);

  const token = useMemo(
    () => ASSETS.find((c) => c.id === tokenId) ?? ASSETS[0],
    [tokenId],
  );

  useEffect(() => {
    if (prevRpcRef.current === rpcUrl) return;
    prevRpcRef.current = rpcUrl;
    cancelFlow();
  }, [rpcUrl, cancelFlow]);

  useEffect(() => {
    setPosLine(null);
    setPosErr(null);
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return;
    }
    let cancel = false;
    void fetchPhiatAccount(rpcUrl, address as Address)
      .then((r) => {
        if (cancel) return;
        if (!r.ok) {
          setPosLine(null);
          setPosErr(r.error);
          return;
        }
        setPosErr(null);
        const hf =
          r.healthFactor === (1n << 256n) - 1n
            ? "∞"
            : formatEther(r.healthFactor);
        setPosLine(
          `Pool reference units · collateral ${formatEther(r.collWei)} · debt ${formatEther(r.debtWei)} · available to borrow ${formatEther(r.availableBorrowsWei)} · health factor ${hf}`,
        );
      })
      .catch(() => {
        if (!cancel) setPosErr("Position read failed. Check the desk RPC.");
      });
    return () => {
      cancel = true;
    };
  }, [address, rpcUrl]);

  const arm = useCallback(() => {
    if (!address) {
      flow.setError("Set signer — Practice money or Wallet");
      return;
    }
    if (!token) {
      flow.setError("pick asset");
      return;
    }
    let plan;
    if (op === "deposit") {
      plan =
        token.id === "pls"
          ? preparePhiatDepositPls({
              amountPls: amount,
              onBehalfOf: address as Address,
            })
          : preparePhiatDepositErc20({
              asset: token.address as Address,
              symbol: token.symbol,
              decimals: token.decimals,
              amount,
              onBehalfOf: address as Address,
            });
    } else if (op === "withdraw") {
      plan =
        token.id === "pls"
          ? preparePhiatWithdrawPls({
              amountPls: amount,
              to: address as Address,
            })
          : preparePhiatWithdrawErc20({
              asset: token.address as Address,
              symbol: token.symbol,
              decimals: token.decimals,
              amount,
              to: address as Address,
            });
    } else if (op === "borrow") {
      plan =
        token.id === "pls"
          ? preparePhiatBorrowPls({ amountPls: amount })
          : preparePhiatBorrowErc20({
              asset: token.address as Address,
              symbol: token.symbol,
              decimals: token.decimals,
              amount,
              onBehalfOf: address as Address,
            });
    } else {
      plan =
        token.id === "pls"
          ? preparePhiatRepayPls({
              amountPls: amount,
              onBehalfOf: address as Address,
            })
          : preparePhiatRepayErc20({
              asset: token.address as Address,
              symbol: token.symbol,
              decimals: token.decimals,
              amount,
              onBehalfOf: address as Address,
            });
    }
    if (plan && "error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [address, amount, flow, op, token]);

  return (
    <div className="phiat-panel nodrag">
      <div className="hint law">
        Pool {PHIAT_LENDING_POOL.slice(0, 10)}… · oracle-incident history —
        clear-sign only
      </div>
      <div className="earn-cdp-face-grid">
        {posLine ? (
          <div className="earn-cdp-face-card live">{posLine}</div>
        ) : posErr ? (
          <div className="earn-cdp-face-card warn">
            Position read failed · {posErr}
          </div>
        ) : address ? (
          <div className="earn-cdp-face-card">Position · reading…</div>
        ) : (
          <div className="earn-cdp-face-card">
            Set a desk address to read collateral, debt and health factor.
          </div>
        )}
      </div>
      <div className="hint law">
        Liquidate · not built · door only — not a sign button
      </div>
      <label className="hint">
        Operation
        <select
          value={op}
          disabled={flow.phase === "signing"}
          onChange={(e) => {
            if (flow.phase !== "signing") flow.cancel();
            setOp(e.target.value as Op);
          }}
        >
          <option value="deposit">Deposit</option>
          <option value="withdraw">Withdraw</option>
          <option value="borrow">Borrow</option>
          <option value="repay">Repay</option>
        </select>
      </label>
      <label className="hint">
        Asset
        <select
          value={tokenId}
          disabled={flow.phase === "signing"}
          onChange={(e) => {
            if (flow.phase !== "signing") flow.cancel();
            setTokenId(e.target.value);
          }}
        >
          {ASSETS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.symbol}
            </option>
          ))}
        </select>
      </label>
      <label className="hint">
        Amount
        <input
          value={amount}
          disabled={flow.phase === "signing"}
          onChange={(e) => {
            if (flow.phase !== "signing") flow.cancel();
            setAmount(e.target.value);
          }}
          placeholder="0.0"
        />
      </label>
      <button type="button" disabled={flow.phase === "signing"} onClick={arm}>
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
            tokenAddress={token?.id === "pls" ? null : (token?.address ?? null)}
            amountHuman={amount || null}
            fromAddress={address}
            trustedAddresses={[PHIAT_LENDING_POOL, PHIAT_WETH_GATEWAY]}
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
            <button
              type="button"
              disabled={flow.phase === "signing"}
              onClick={flow.cancel}
            >
              Cancel
            </button>
          </div>
        </>
      ) : null}
      {flow.error ? <div className="hint law">{flow.error}</div> : null}
      {flow.txHashes.length > 0 ? (
        <div className="hint">
          tx {flow.txHashes.map((h) => h.slice(0, 10)).join(" · ")}…
        </div>
      ) : null}
      <PhiatCollateralFold />
    </div>
  );
}
