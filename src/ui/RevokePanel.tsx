/**
 * Known-spender allowance scan + batch revoke.
 * Same face inside Wallet Watch and the Revoke shelf card.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { getAddress, maxUint256, type Address } from "viem";
import { prepareBatchRevokePlan } from "../chain/actions/walletBatchRevoke";
import {
  scanWalletAllowances,
  type AllowanceRow,
  type WatchToken,
} from "../chain/walletApprovals";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { PULSE_TEST_CHAIN_ID } from "../chain/testMarket";
import { testnetRevokeWatch } from "../chain/testnetRevokeWatch";
import { PULSE_COINS } from "../modules/coins";
import { PULSECHAIN } from "../modules/pulsechain";
import { pulseRevokeHref, revokeCashHref } from "../modules/revoke";
import { confirmBroadcastLabel } from "../wallet/confirmCopy";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { TxRiskStrip } from "./TxRiskStrip";
import { isWatchAddr } from "./walletWatchUtils";

const SCAN_TOKENS: WatchToken[] = PULSE_COINS.filter(
  (c) => c.address && c.id !== "pls",
).map((c) => ({
  address: c.address as Address,
  symbol: c.symbol,
  decimals: c.decimals,
}));

type Props = {
  /** Wallet Watch already picked the owner. */
  owner?: Address;
  nodeId?: string;
  overrideAddress?: string;
};

function resolveOwner(
  owner: Address | undefined,
  overrideAddress: string,
  deskAddress: string | null,
): Address | null {
  if (owner) return owner;
  const raw = overrideAddress.trim() || deskAddress || "";
  if (!isWatchAddr(raw)) return null;
  try {
    return getAddress(raw);
  } catch {
    return null;
  }
}

function amountFace(row: AllowanceRow): string {
  if (row.allowance === maxUint256) return "unlimited";
  const raw = row.allowanceLabel;
  if (raw.length > 14) return `${raw.slice(0, 12)}…`;
  return raw;
}

export function RevokePanel({ owner, nodeId, overrideAddress = "" }: Props) {
  const { updateNodeData } = useReactFlow();
  const { rpcUrl, chainId, address: deskAddress } = useDesk();
  const flow = useClearSignFlow();
  const [rows, setRows] = useState<AllowanceRow[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [phase, setPhase] = useState<"idle" | "scanning">("idle");
  const [scanErr, setScanErr] = useState<string | null>(null);
  const scanScope = useRef<{ seq: number; alive: boolean }>({
    seq: 0,
    alive: true,
  });

  const resolved = useMemo(
    () => resolveOwner(owner, overrideAddress, deskAddress),
    [deskAddress, overrideAddress, owner],
  );
  const onPulse = chainId === PULSECHAIN.chainId;
  const onTest = chainId === PULSE_TEST_CHAIN_ID;
  const canScan = onPulse || onTest;

  const rowKey = useCallback(
    (r: AllowanceRow) => `${r.token}:${r.spender}`,
    [],
  );

  const selectedRows = useMemo(
    () => rows.filter((r) => selected.has(rowKey(r))),
    [rowKey, rows, selected],
  );

  const unlimitedSelected = useMemo(
    () => selectedRows.filter((r) => r.allowance === maxUint256),
    [selectedRows],
  );

  const cancel = flow.cancel;
  useEffect(() => {
    const scope = { seq: 0, alive: true };
    scanScope.current = scope;
    setRows([]);
    setSelected(new Set());
    setScanErr(null);
    setPhase("idle");
    cancel();
    return () => {
      scope.alive = false;
    };
  }, [resolved, chainId, rpcUrl, cancel]);

  const onScan = useCallback(async () => {
    if (!resolved || !canScan) return;
    const scope = scanScope.current;
    const version = ++scope.seq;
    setPhase("scanning");
    setScanErr(null);
    setRows([]);
    setSelected(new Set());
    cancel();
    try {
      const watch = onTest ? await testnetRevokeWatch(rpcUrl, resolved) : null;
      if (!scope.alive || version !== scope.seq) return;
      const { rows, failed, total } = await scanWalletAllowances(
        rpcUrl,
        resolved,
        watch?.tokens ?? SCAN_TOKENS,
        watch?.spenders,
      );
      if (!scope.alive || version !== scope.seq) return;
      setRows(rows);
      setSelected(new Set(rows.map(rowKey)));
      if (failed) {
        setScanErr(`Incomplete scan. ${failed} of ${total} allowance reads failed.`);
      } else if (!rows.length) {
        setScanErr("No open allowances for the tokens and spenders checked.");
      }
    } catch {
      if (scope.alive && version === scope.seq) {
        setScanErr("Allowance scan failed. Try scanning again.");
      }
    } finally {
      if (scope.alive && version === scope.seq) setPhase("idle");
    }
  }, [canScan, cancel, onTest, resolved, rowKey, rpcUrl]);

  const toggle = useCallback(
    (key: string) => {
      if (flow.phase === "signing") return;
      if (flow.phase === "preview") cancel();
      setSelected((prev) => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      });
    },
    [cancel, flow.phase],
  );

  const onPreviewRevoke = useCallback(() => {
    const plan = prepareBatchRevokePlan(selectedRows, chainId);
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [chainId, flow, selectedRows]);

  return (
    <div className="wallet-allowances nodrag">
      {nodeId ? (
        <label className="treasure-field">
          Address
          <input
            value={overrideAddress}
            placeholder={deskAddress ?? "0x…"}
            spellCheck={false}
            onChange={(e) =>
              updateNodeData(nodeId, { overrideAddress: e.target.value })
            }
          />
        </label>
      ) : null}
      <div className="title-row" style={{ gap: 6 }}>
        <button
          type="button"
          disabled={phase === "scanning" || !resolved || !canScan}
          onClick={() => void onScan()}
        >
          {phase === "scanning" ? "Scanning…" : "Scan allowances"}
        </button>
        {rows.length > 0 ? (
          <button
            type="button"
            disabled={!selectedRows.length || flow.phase === "signing"}
            onClick={onPreviewRevoke}
          >
            Revoke selected ({selectedRows.length})
          </button>
        ) : null}
      </div>
      {!canScan ? (
        <div className="hint">Switch the desk to PulseChain before scanning.</div>
      ) : null}
      {onTest ? (
        <div className="hint">Test router, and the coins this desk already deployed.</div>
      ) : null}
      {onPulse && !resolved ? (
        <div className="hint">Connect a signer, or paste an address.</div>
      ) : null}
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
                  disabled={flow.phase === "signing"}
                  onChange={() => toggle(key)}
                />
                <span className="sym">{r.symbol}</span>
                <span className="sp">{r.spenderLabel}</span>
                <span className="amt" title={r.allowanceLabel}>
                  {amountFace(r)}
                </span>
              </label>
            );
          })}
        </div>
      ) : null}
      {flow.preview ? (
        <>
          {unlimitedSelected.length ? (
            <div className="hint law clear-sign-unlimited-revoke">
              Prior allowance
              {unlimitedSelected.length === 1 ? "" : "s"}{" "}
              <strong>unlimited</strong>
              {unlimitedSelected.length === 1
                ? ` (${unlimitedSelected[0]!.symbol} → ${unlimitedSelected[0]!.spenderLabel})`
                : ` · ${unlimitedSelected.length} spenders`}{" "}
              — confirm sets each approval to 0.
            </div>
          ) : null}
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
              onClick={(event) => void flow.confirm(event.nativeEvent)}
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
      <div className="revoke-links">
        <a
          href={resolved ? revokeCashHref(resolved) : "https://revoke.cash"}
          target="_blank"
          rel="noreferrer"
        >
          revoke.cash
        </a>
        <a href={pulseRevokeHref()} target="_blank" rel="noreferrer">
          pulserevoke
        </a>
      </div>
    </div>
  );
}
