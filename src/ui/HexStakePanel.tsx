/**
 * In-desk HEX stakeStart / stakeEnd — clear-sign, same Connect spine as PulseX.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Address, Hex } from "viem";
import { useDesk } from "../desk/DeskContext";
import type { HexStakeRow } from "../chain/hexStakes";
import {
  HEX_STAKE_DAYS_MAX,
  HEX_STAKE_DAYS_MIN,
  parseHexAmount,
  parseStakeDays,
  hexStakeGoodAccountingOpen,
  prepareStakeEnd,
  prepareStakeStart,
  type PreparedHexTx,
} from "../chain/hexStakeTx";
import { prepareHexGoodAccountingOwnPlan } from "../chain/actions/hexGoodAccounting";
import {
  deskBroadcastHint,
  deskCanBroadcast,
  signAndBroadcastDesk,
} from "../lab/signDeskTx";
import {
  isConnectUserAbort,
  plainConnectError,
} from "../trezor/plainConnectError";
import { HEX_TOKEN } from "../chain/hexGlobal";
import {
  confirmBroadcastLabel,
  missingSignerHint,
} from "../wallet/confirmCopy";
import {
  ClearSignTxSummary,
  type ClearSignTxLine,
} from "./ClearSignTxSummary";
import { TxRiskStrip } from "./TxRiskStrip";

type Phase = "idle" | "preview" | "signing" | "done";

type Props = {
  stakes: HexStakeRow[];
  currentDay: number | null;
  balLabel: string | null;
  onRefresh: () => void;
  /** On-chain stakeCount when face is capped. */
  stakeCount?: number | null;
  truncated?: boolean;
  /** Protocol T-Share rate label — estimate context only. */
  shareRateLabel?: string | null;
};

export function HexStakePanel({
  stakes,
  currentDay,
  balLabel,
  onRefresh,
  stakeCount = null,
  truncated = false,
  shareRateLabel = null,
}: Props) {
  const { address, addressSource, derivationPath, chainId, rpcUrl } =
    useDesk();
  const [amount, setAmount] = useState("1000");
  const [days, setDays] = useState("365");
  const [phase, setPhase] = useState<Phase>("idle");
  const [preview, setPreview] = useState<ClearSignTxLine[] | null>(null);
  const [pending, setPending] = useState<PreparedHexTx | null>(null);
  const [previewAmount, setPreviewAmount] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const clearPreview = useCallback(() => {
    setPreview(null);
    setPending(null);
    setPreviewAmount(null);
    setPhase((p) => (p === "preview" || p === "signing" ? "idle" : p));
  }, []);

  const armTx = useCallback(
    (tx: PreparedHexTx, riskAmountHuman: string | null) => {
      setError(null);
      setTxHash(null);
      if (!address) {
        setError(missingSignerHint());
        return;
      }
      setPreview([
        {
          chainId,
          label: tx.label,
          to: tx.to,
          valueWei: tx.value,
          data: tx.data,
        },
      ]);
      setPending(tx);
      setPreviewAmount(riskAmountHuman);
      setPhase("preview");
    },
    [address, chainId],
  );

  const bagHearts = useCallback((): bigint | null => {
    if (!balLabel) return null;
    const raw = balLabel.replace(/,/g, "").replace(/\s*HEX\s*$/i, "").trim();
    return parseHexAmount(raw);
  }, [balLabel]);

  const onUseBagMax = useCallback(() => {
    const bag = bagHearts();
    if (bag == null || bag <= 0n) {
      setError("no bag balance to fill");
      return;
    }
    /* HEX faces use 8 decimals — keep human string without trailing dust noise */
    const whole = bag / 100_000_000n;
    const frac = bag % 100_000_000n;
    const fracStr = frac.toString().padStart(8, "0").replace(/0+$/, "");
    setAmount(fracStr ? `${whole}.${fracStr}` : whole.toString());
    clearPreview();
    setError(null);
  }, [bagHearts, clearPreview]);

  const onPreviewStake = useCallback(() => {
    const hearts = parseHexAmount(amount);
    const d = parseStakeDays(days);
    if (hearts == null) {
      setError("Enter a positive HEX amount in whole hearts (1 heart = 0.00000001 HEX).");
      return;
    }
    if (d == null) {
      setError(`days ${HEX_STAKE_DAYS_MIN}–${HEX_STAKE_DAYS_MAX}`);
      return;
    }
    const bag = bagHearts();
    if (bag != null && hearts > bag) {
      setError(
        `amount ${amount} HEX > bag ${balLabel ?? "—"} — Use bag max or lower`,
      );
      return;
    }
    armTx(prepareStakeStart(hearts, d), amount);
  }, [amount, armTx, bagHearts, balLabel, days]);

  const onEnd = useCallback(
    (row: HexStakeRow) => {
      const endDay = row.lockedDay + row.stakedDays;
      const effectiveDay = row.unlockedDay || currentDay;
      const mature = effectiveDay == null ? undefined : effectiveDay >= endDay;
      armTx(
        prepareStakeEnd(row.index, row.stakeId, {
          formattedHex: row.formattedHex,
          mature,
        }),
        row.formattedHex,
      );
    },
    [armTx, currentDay],
  );

  useEffect(() => {
    clearPreview();
    setError(null);
    setTxHash(null);
  }, [address, chainId, clearPreview]);

  const onGoodAccounting = useCallback(
    (row: HexStakeRow) => {
      if (!address) {
        setError("Need desk address for goodAccounting");
        return;
      }
      const plan = prepareHexGoodAccountingOwnPlan({
        staker: address as Address,
        stakeIndex: row.index,
        stakeId: row.stakeId,
      });
      if ("error" in plan) {
        setError(plan.error);
        return;
      }
      const step = plan.steps[0];
      if (!step?.to || !step.data) {
        setError("empty goodAccounting plan");
        return;
      }
      armTx(
        {
          to: step.to,
          data: step.data,
          value: step.value,
          label: step.label,
        },
        null,
      );
    },
    [address, armTx],
  );

  const canBroadcast = deskCanBroadcast({
    addressSource,
    rpcUrl,
    from: address,
  });

  const onConfirm = useCallback(async () => {
    if (!pending || !address) return;
    if (!canBroadcast) {
      setError(deskBroadcastHint({ addressSource, rpcUrl, from: address }));
      return;
    }
    setPhase("signing");
    const r = await signAndBroadcastDesk({
      reviewed: preview,
      rpcUrl,
      from: address as Address,
      addressSource,
      derivationPath,
      tx: {
        to: pending.to,
        data: pending.data as Hex,
        value: pending.value,
        chainId,
      },
    });
    if (!mountedRef.current) return;
    if (!r.ok) {
      if (isConnectUserAbort(r.error)) {
        setError(plainConnectError(r.error));
        clearPreview();
        return;
      }
      setError(
        addressSource === "trezor"
          ? plainConnectError(r.error)
          : r.error,
      );
      setPhase("preview");
      return;
    }
    setTxHash(r.hash);
    setPreview(null);
    setPending(null);
    setPreviewAmount(null);
    setPhase("done");
    onRefresh();
  }, [
    preview,
    address,
    addressSource,
    canBroadcast,
    chainId,
    clearPreview,
    derivationPath,
    onRefresh,
    pending,
    rpcUrl,
  ]);

  return (
    <div className="hex-stake nodrag nowheel">
      <div className="hex-stake-label">Stake HEX</div>
      {balLabel ? (
        <div className="hint hex-bag-row">
          bag {balLabel}{" "}
          <button type="button" className="ghost-link" onClick={onUseBagMax}>
            Use bag max
          </button>
        </div>
      ) : null}
      <div className="hex-stake-form">
        <label className="hex-field">
          <span>Amount</span>
          <input
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              clearPreview();
            }}
            placeholder="HEX"
          />
        </label>
        <label className="hex-field">
          <span>Days</span>
          <input
            type="text"
            inputMode="numeric"
            value={days}
            onChange={(e) => {
              setDays(e.target.value);
              clearPreview();
            }}
            placeholder={`${HEX_STAKE_DAYS_MIN}–${HEX_STAKE_DAYS_MAX}`}
          />
        </label>
      </div>
      <div className="hint law">
        Length is days only ({HEX_STAKE_DAYS_MIN}–{HEX_STAKE_DAYS_MAX}). Longer
        locks longer; shorter unlocks sooner — no share-rate lecture on this
        face.
      </div>
      <div className="hex-stake-actions">
        <button type="button" onClick={onPreviewStake}>
          Preview stakeStart
        </button>
        <button type="button" onClick={onRefresh}>
          Refresh stakes
        </button>
      </div>

      <div className="hex-stake-label">
        Your stakes
        {stakeCount != null && stakeCount > 0
          ? ` · ${stakeCount}${truncated ? "+" : ""} on-chain`
          : null}
      </div>
      {stakes.length === 0 ? (
        <div className="hint">No open stakes on this address</div>
      ) : (
        <ul className="hex-stake-rows">
          {stakes.map((row) => {
            const endDay = row.lockedDay + row.stakedDays;
            const effectiveDay = row.unlockedDay || currentDay;
            const mature = effectiveDay == null ? undefined : effectiveDay >= endDay;
            const daysLeft =
              currentDay != null && !mature && row.unlockedDay === 0
                ? Math.max(0, endDay - currentDay)
                : null;
            const gaOpen = hexStakeGoodAccountingOpen(row, currentDay);
            const sharesShort =
              row.stakeShares > 0n
                ? `${row.stakeShares.toString().slice(0, 8)}${
                    row.stakeShares.toString().length > 8 ? "…" : ""
                  }`
                : null;
            return (
              <li key={`stake-${row.stakeId}-${row.index}`}>
                <div className="hex-stake-row-main">
                  <span className="idx">#{row.index}</span>
                  <span className="hint">id {row.stakeId}</span>
                  <span className="amt">{row.formattedHex} HEX</span>
                  <span className="days">{row.stakedDays}d</span>
                  <span className="hint" title={`locked day ${row.lockedDay}`}>
                    end day {endDay}
                    {daysLeft != null ? ` · ${daysLeft}d left` : null}
                  </span>
                  {sharesShort ? (
                    <span className="hint" title="stakeShares">
                      sh {sharesShort}
                    </span>
                  ) : null}
                  {row.isAutoStake ? (
                    <span className="hint" title="isAutoStake">
                      auto
                    </span>
                  ) : null}
                  {mature ? <span className="mature">mature</span> : null}
                  {gaOpen ? <span className="ga-due">GA open</span> : null}
                </div>
                <div
                  className="hint"
                  title={
                    shareRateLabel
                      ? `T-Share rate ${shareRateLabel} · interest not simulated`
                      : "Interest / penalty not simulated on this face"
                  }
                >
                  Principal {row.formattedHex} HEX
                  {shareRateLabel ? ` · rate ${shareRateLabel}` : ""}
                </div>
                <div className="hex-stake-row-actions">
                  <button
                    type="button"
                    title={
                      mature == null ? "stakeEnd — maturity unknown" : mature
                        ? "stakeEnd — unstake mature stake (clear-sign)"
                        : "stakeEnd — early end pays penalty (clear-sign)"
                    }
                    onClick={() => onEnd(row)}
                  >
                    Unstake
                  </button>
                  <button
                    type="button"
                    disabled={!gaOpen}
                    title={
                      gaOpen
                        ? "stakeGoodAccounting — caller pays gas; rewards to staker"
                        : "Not mature or stake already ended"
                    }
                    onClick={() => onGoodAccounting(row)}
                  >
                    Good acct
                  </button>
                </div>
              </li>
            );
          })}
          {truncated && stakeCount != null ? (
            <li className="hex-stake-more muted">
              +{stakeCount - stakes.length} more on-chain
            </li>
          ) : null}
        </ul>
      )}

      {error ? <div className="hint hex-err">{error}</div> : null}
      {txHash ? (
        <div className="hint">
          sent {txHash.slice(0, 10)}…{txHash.slice(-6)}
        </div>
      ) : null}

      {preview ? (
        <>
          <ClearSignTxSummary
            lines={preview}
            addressSource={addressSource}
            footer={deskBroadcastHint({
              addressSource,
              rpcUrl,
              from: address,
            })}
          />
          <div
            className="hint law"
            title="The wallet charges network gas. The HEX contract determines the payout when a stake ends."
          >
            Network gas applies. Ending a stake early can reduce the payout.
          </div>
          <TxRiskStrip tokenAddress={HEX_TOKEN} amountHuman={previewAmount} />
          <div className="hex-stake-actions">
            {canBroadcast ? (
              <button
                type="button"
                disabled={phase === "signing"}
                onClick={() => void onConfirm()}
              >
                {confirmBroadcastLabel(addressSource, phase === "signing")}
              </button>
            ) : (
              <div className="hint law">
                {deskBroadcastHint({
                  addressSource,
                  rpcUrl,
                  from: address,
                })}
              </div>
            )}
            <button
              type="button"
              disabled={phase === "signing"}
              onClick={clearPreview}
            >
              Cancel
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
