/**
 * Run stakeGoodAccounting for any staker (mature / overdue stakes).
 */
import { useCallback, useMemo, useState } from "react";
import type { HexStakeRow } from "../chain/hexStakes";
import { hexStakeGoodAccountingOpen } from "../chain/hexStakeTx";
import { prepareHexGoodAccountingPlan } from "../chain/actions/hexGoodAccounting";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { useDesk } from "../desk/DeskContext";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type Props = {
  stakes?: HexStakeRow[];
  currentDay?: number | null;
};

export function HexGoodAccountingFold({
  stakes = [],
  currentDay = null,
}: Props) {
  const { address } = useDesk();
  const flow = useClearSignFlow();
  const [staker, setStaker] = useState("");
  const [stakeIndex, setStakeIndex] = useState("");
  const [stakeId, setStakeId] = useState("");

  const gaOpenRows = useMemo(
    () => stakes.filter((row) => hexStakeGoodAccountingOpen(row, currentDay)),
    [currentDay, stakes],
  );

  const fillFromRow = useCallback((row: HexStakeRow, stakerAddr: string) => {
    setStaker(stakerAddr);
    setStakeIndex(String(row.index));
    setStakeId(String(row.stakeId));
    flow.cancel();
  }, [flow]);

  const onPreview = useCallback(() => {
    const idx = Number(stakeIndex.trim());
    const id = Number(stakeId.trim());
    const plan = prepareHexGoodAccountingPlan({
      staker,
      stakeIndex: idx,
      stakeId: id,
    });
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [flow, stakeId, stakeIndex, staker]);

  const sent = flow.txHashes[0];

  return (
    <details className="hex-ga-other nodrag" open>
      <summary className="hex-stake-label">
        Good accounting · other address
      </summary>
      <div className="hint">
        Caller signs stakeGoodAccounting; rewards stay with the staker per HEX.
        Stake id is uint40 from stakeLists (on-chain stakeId).
      </div>
      <label className="hex-field">
        <span>Staker</span>
        <input
          value={staker}
          onChange={(e) => setStaker(e.target.value)}
          placeholder="0x…"
        />
      </label>
      {address ? (
        <button
          type="button"
          className="hex-ga-fill"
          onClick={() => address && setStaker(address)}
        >
          Use desk address
        </button>
      ) : null}
      <label className="hex-field">
        <span>Stake #</span>
        <input
          value={stakeIndex}
          onChange={(e) => setStakeIndex(e.target.value)}
          inputMode="numeric"
          placeholder="index"
        />
      </label>
      <label className="hex-field">
        <span>Stake id</span>
        <input
          value={stakeId}
          onChange={(e) => setStakeId(e.target.value)}
          inputMode="numeric"
          placeholder="uint40"
        />
      </label>
      {address && gaOpenRows.length > 0 ? (
        <div className="hex-ga-pick">
          <span className="hint">Fill from my stakes · GA open</span>
          <ul>
            {gaOpenRows.map((row) => (
              <li key={`${row.index}-${row.stakeId}`}>
                <button
                  type="button"
                  onClick={() => fillFromRow(row, address)}
                >
                  #{row.index} · id {row.stakeId} · {row.formattedHex} HEX
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : address && stakes.length > 0 ? (
        <div className="hint">No GA-open stakes on this face yet</div>
      ) : null}
      <button type="button" onClick={onPreview}>
        Preview goodAccounting
      </button>
      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <div className="hex-stake-actions">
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
      {sent ? (
        <div className="hint">
          sent {sent.slice(0, 10)}…{sent.slice(-6)}
        </div>
      ) : null}
      {flow.error ? <div className="hint hex-err">{flow.error}</div> : null}
    </details>
  );
}