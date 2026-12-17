/** Maximus TEAM + perpetual pool clear-sign (Blockscout verified). */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Address } from "viem";
import {
  MAXIMUS_POOLS,
  MAXIMUS_POOL_WRITES,
  MAXIMUS_TEAM,
  MAXIMUS_TEAM_WRITES,
  digMaximusTeamFace,
  fetchMaximusFaceBalances,
  formatMaximusTeamFace,
  type MaximusBalanceRow,
  prepareMaximusPoolEndStake,
  prepareMaximusPoolPledge,
  prepareMaximusPoolRedeem,
  prepareMaximusPoolStakeHex,
  prepareMaximusTeamClaim,
  prepareMaximusTeamEnd,
  prepareMaximusTeamStake,
} from "../chain/maximus";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { TxRiskStrip } from "./TxRiskStrip";
import { coalesce, POLITE } from "../lib/polite";
import { publishOnChainReality } from "../modules/reality";

type Lane = "team" | "pool";
type TeamOp = "stake" | "end" | "earlyEnd" | "claim";
type PoolOp = "pledge" | "stakeHex" | "redeem" | "endStake";

export function MaximusFold() {
  const flow = useClearSignFlow();
  const cancelFlow = flow.cancel;
  const { address, rpcUrl } = useDesk();
  const [balRows, setBalRows] = useState<MaximusBalanceRow[]>([]);
  const [balErr, setBalErr] = useState<string | null>(null);
  const [lane, setLane] = useState<Lane>("team");
  const [teamOp, setTeamOp] = useState<TeamOp>("stake");
  const [poolOp, setPoolOp] = useState<PoolOp>("pledge");
  const [writeHint, setWriteHint] = useState(MAXIMUS_TEAM_WRITES.join(", "));
  const [teamFaceErr, setTeamFaceErr] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [stakeId, setStakeId] = useState("");
  const [stakeIndex, setStakeIndex] = useState("");
  const [poolStakeId, setPoolStakeId] = useState("");
  const [ticker, setTicker] = useState("MAXI");
  const [pool, setPool] = useState<string>(MAXIMUS_POOLS[0]!.id);
  const prevRpcRef = useRef(rpcUrl);

  useEffect(() => {
    if (prevRpcRef.current === rpcUrl) return;
    prevRpcRef.current = rpcUrl;
    cancelFlow();
  }, [rpcUrl, cancelFlow]);

  useEffect(() => {
    let cancel = false;
    void (async () => {
      try {
        const r = await coalesce("maximus:team-face", POLITE.blockscoutTtlMs, digMaximusTeamFace);
        if (cancel) return;
        if ("error" in r) {
          setTeamFaceErr(r.error);
          return;
        }
        setTeamFaceErr(null);
        setWriteHint(formatMaximusTeamFace(r));
      } catch (e) {
        if (!cancel) setTeamFaceErr(e instanceof Error ? e.message : "TEAM face read failed");
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    setBalRows([]);
    setBalErr(null);
    publishOnChainReality("stake-maximus", false);
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) return;
    let cancel = false;
    void fetchMaximusFaceBalances(rpcUrl, address as Address)
      .then((r) => {
        if (cancel) return;
        publishOnChainReality("stake-maximus", r.ok);
        if (!r.ok) {
          setBalRows([]);
          setBalErr(r.error);
          return;
        }
        setBalErr(null);
        setBalRows(r.rows);
      })
      .catch(() => {
        if (cancel) return;
        publishOnChainReality("stake-maximus", false);
        setBalErr("Balance read failed. Check the desk RPC.");
      });
    return () => {
      cancel = true;
    };
  }, [address, rpcUrl]);

  const amountPlaceholder = useMemo(() => {
    if (lane === "team") {
      if (teamOp === "claim") return "";
      return teamOp === "stake" ? "TEAM amount" : "TEAM unstake amount";
    }
    if (poolOp === "pledge") return "HEX amount";
    if (poolOp === "redeem") return "pool token amount";
    return "";
  }, [lane, poolOp, teamOp]);

  const arm = useCallback(() => {
    if (flow.phase === "signing") return;
    let plan;
    if (lane === "team") {
      switch (teamOp) {
        case "stake":
          plan = prepareMaximusTeamStake({ amountHuman: amount });
          break;
        case "end":
          plan = prepareMaximusTeamEnd({
            stakeId,
            amountHuman: amount,
            early: false,
          });
          break;
        case "earlyEnd":
          plan = prepareMaximusTeamEnd({
            stakeId,
            amountHuman: amount,
            early: true,
          });
          break;
        case "claim":
          plan = prepareMaximusTeamClaim({ ticker });
          break;
      }
    } else {
      switch (poolOp) {
        case "pledge":
          plan = prepareMaximusPoolPledge({ pool, amountHuman: amount });
          break;
        case "stakeHex":
          plan = prepareMaximusPoolStakeHex({ pool });
          break;
        case "redeem":
          plan = prepareMaximusPoolRedeem({ pool, amountHuman: amount });
          break;
        case "endStake":
          plan = prepareMaximusPoolEndStake({
            pool,
            stakeIndex,
            stakeId: poolStakeId,
          });
          break;
      }
    }
    if (!plan || "error" in plan) {
      flow.setError(plan && "error" in plan ? plan.error : "no plan");
      return;
    }
    flow.arm(plan);
  }, [
    amount,
    flow,
    lane,
    pool,
    poolOp,
    poolStakeId,
    stakeId,
    stakeIndex,
    teamOp,
    ticker,
  ]);

  const needsAmount =
    lane === "team"
      ? teamOp !== "claim"
      : poolOp === "pledge" || poolOp === "redeem";

  const signing = flow.phase === "signing";
  const selectedPoolAddress = MAXIMUS_POOLS.find((p) => p.id === pool)?.address;
  const trustedAddresses = selectedPoolAddress
    ? [MAXIMUS_TEAM, selectedPoolAddress]
    : [MAXIMUS_TEAM];

  return (
    <details className="maximus-fold nodrag">
      <summary>Maximus TEAM / pools</summary>
      <div className="hint law">
        TEAM {MAXIMUS_TEAM.slice(0, 10)}… · W {writeHint}
      </div>
      {teamFaceErr ? (
        <div className="hint warn">TEAM face · {teamFaceErr}</div>
      ) : null}
      <div className="hint fine">
        Pools · W {MAXIMUS_POOL_WRITES.join(", ")}
      </div>
      {balErr ? (
        <div className="hint warn">Balances · {balErr}</div>
      ) : balRows.length > 0 ? (
        <ul className="hex-stake-rows">
          {balRows.map((row) => (
            <li key={row.id}>
              {row.id} · {row.amount}
            </li>
          ))}
        </ul>
      ) : address ? (
        <div className="hint">Balances · none on TEAM / pools</div>
      ) : (
        <div className="hint">Balances · connect to read TEAM / pools</div>
      )}
      <div className="cs-fold-grid nodrag">
        <label>
          Lane
          <select
            value={lane}
            disabled={signing}
            onChange={(e) => {
              if (!signing) cancelFlow();
              setLane(e.target.value as Lane);
            }}
            className="nodrag"
          >
            <option value="team">TEAM</option>
            <option value="pool">Perp pool</option>
          </select>
        </label>
        {lane === "team" ? (
          <label>
            Op
            <select
              value={teamOp}
              disabled={signing}
              onChange={(e) => {
                if (!signing) cancelFlow();
                setTeamOp(e.target.value as TeamOp);
              }}
              className="nodrag"
            >
              <option value="stake">stakeTeam</option>
              <option value="end">endCompletedStake</option>
              <option value="earlyEnd">earlyEndStakeTeam</option>
              <option value="claim">prepareClaim</option>
            </select>
          </label>
        ) : (
          <>
            <label>
              Pool
              <select
                value={pool}
                disabled={signing}
                onChange={(e) => {
                  if (!signing) cancelFlow();
                  setPool(e.target.value);
                }}
                className="nodrag"
              >
                {MAXIMUS_POOLS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Op
              <select
                value={poolOp}
                disabled={signing}
                onChange={(e) => {
                  if (!signing) cancelFlow();
                  setPoolOp(e.target.value as PoolOp);
                }}
                className="nodrag"
              >
                <option value="pledge">pledgeHEX</option>
                <option value="stakeHex">stakeHEX</option>
                <option value="redeem">redeemHEX</option>
                <option value="endStake">endStakeHEX</option>
              </select>
            </label>
          </>
        )}
        {teamOp === "claim" && lane === "team" ? (
          <label>
            Ticker
            <input
              value={ticker}
              disabled={signing}
              onChange={(e) => {
                if (!signing) cancelFlow();
                setTicker(e.target.value);
              }}
              placeholder="MAXI"
            />
          </label>
        ) : null}
        {(teamOp === "end" || teamOp === "earlyEnd" || (lane === "pool" && poolOp === "endStake")) ? (
          <div className="hint law" title="No stakeLists face yet — paste from explorer / stakeTeam receipt">
            End needs stake id from your stakeTeam / pool stake tx — bag face is balances only
          </div>
        ) : null}
        {(teamOp === "end" || teamOp === "earlyEnd") && lane === "team" ? (
          <label>
            stakeID
            <input
              value={stakeId}
              disabled={signing}
              onChange={(e) => {
                if (!signing) cancelFlow();
                setStakeId(e.target.value);
              }}
              placeholder="uint"
            />
          </label>
        ) : null}
        {lane === "pool" && poolOp === "endStake" ? (
          <>
            <label>
              stakeIndex
              <input
                value={stakeIndex}
                disabled={signing}
                onChange={(e) => {
                  if (!signing) cancelFlow();
                  setStakeIndex(e.target.value);
                }}
                placeholder="uint"
              />
            </label>
            <label>
              stakeId
              <input
                value={poolStakeId}
                disabled={signing}
                onChange={(e) => {
                  if (!signing) cancelFlow();
                  setPoolStakeId(e.target.value);
                }}
                placeholder="uint40"
              />
            </label>
          </>
        ) : null}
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
            tokenAddress={lane === "pool" ? (selectedPoolAddress ?? MAXIMUS_TEAM) : MAXIMUS_TEAM}
            amountHuman={needsAmount ? amount : null}
            fromAddress={address}
            trustedAddresses={trustedAddresses}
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
