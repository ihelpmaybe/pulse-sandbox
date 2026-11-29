/**
 * Scan desk-known spenders and batch-revoke allowances (clear-sign).
 */
import { useCallback, useMemo, useState } from "react";
import type { Address } from "viem";
import { prepareBatchRevokePlan } from "../chain/actions/walletBatchRevoke";
import {
  scanWalletAllowances,
  type AllowanceRow,
  type WatchToken,
} from "../chain/walletApprovals";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { useDesk } from "../desk/DeskContext";
import { confirmBroadcastLabel } from "../wallet/confirmCopy";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { TxRiskStrip } from "./TxRiskStrip";
import { PULSE_COINS } from "../modules/coins";

const SCAN_TOKENS: WatchToken[] = PULSE_COINS.filter(
  (c) => c.address && c.id !== "pls",
).map((c) => ({
  address: c.address as Address,
  symbol: c.symbol,
  decimals: c.decimals,
}));

type Props = { watchAddress: Address };

export function WalletAllowancesFold({ watchAddress }: Props) {
  const { rpcUrl } = useDesk();
  const flow = useClearSignFlow();
  const [rows, setRows] = useState<AllowanceRow[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [phase, setPhase] = useState<"idle" | "scanning">("idle");
  const [scanErr, setScanErr] = useState<string | null>(null);

  const rowKey = useCallback(
    (r: AllowanceRow) => `${r.token}:${r.spender}`,
    [],
  );

  const selectedRows = useMemo(
    () => rows.filter((r) => selected.has(rowKey(r))),
    [rowKey, rows, selected],
  );

  const onScan = useCallback(async () => {
    setPhase("scanning");
    setScanErr(null);
    setRows([]);
    setSelected(new Set());
    flow.cancel();
    const found = await scanWalletAllowances(
      rpcUrl,
      watchAddress,
      SCAN_TOKENS,
    );
    setRows(found);
    setSelected(new Set(found.map((r) => rowKey(r))));
    setPhase("idle");
    if (!found.length) {
      setScanErr("No allowances on desk-known spenders for core tokens.");
    }
  }, [flow, rowKey, rpcUrl, watchAddress]);

  const toggle = useCallback(
    (key: string) => {
      setSelected((prev) => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      });
    },
    [],
  );

  const onPreviewRevoke = useCallback(() => {
    const plan = prepareBatchRevokePlan(selectedRows);
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [flow, selectedRows]);

  return (
    <div className="wallet-allowances nodrag">
      <div className="title-row" style={{ gap: 6 }}>
        <button type="button" disabled={phase === "scanning"} onClick={() => void onScan()}>
          {phase === "scanning" ? "Scanning…" : "Scan allowances"}
        </button>
        {rows.length > 0 ? (
          <button
            type="button"
            disabled={!selectedRows.length}
            onClick={onPreviewRevoke}
          >
            Revoke selected ({selectedRows.length})
          </button>
        ) : null}
      </div>
      {scanErr ? <div className="hint">{scanErr}</div> : null}
      {rows.length > 0 ? (
        <div className="ww-allow-grid">
          {rows.map((r) => {
            const key = rowKey(r);
            return (
              <label key={key} className="ww-allow-card">
                <input
                  type="checkbox"
                  checked={selected.has(key)}
                  onChange={() => toggle(key)}
                />
                <span className="sym">{r.symbol}</span>
                <span className="sp">{r.spenderLabel}</span>
                <span className="amt" title={r.allowance.toString()}>
                  {r.allowanceLabel}
                </span>
              </label>
            );
          })}
        </div>
      ) : null}
      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <TxRiskStrip tokenAddress={null} amountHuman={null} />
          <div className="title-row" style={{ gap: 6 }}>
            <button
              type="button"
              disabled={!flow.canBroadcast || flow.phase === "signing"}
              onClick={() => void flow.confirm()}
            >
              {flow.phase === "signing"
                ? confirmBroadcastLabel(flow.addressSource, true)
                : "Confirm batch"}
            </button>
            <button type="button" onClick={flow.cancel}>
              Cancel
            </button>
          </div>
        </>
      ) : null}
      {flow.error ? <div className="hint law">{flow.error}</div> : null}
    </div>
  );
}