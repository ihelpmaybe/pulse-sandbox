/** Hedron + HSIM — ABI-first clear-sign (shelf node). */
import { useCallback, useEffect, useState } from "react";
import type { Address } from "viem";
import {
  HEDRON_CONTRACTS,
  prepareHedronClaimInstanced,
  prepareHedronClaimNative,
  prepareHedronLoanInstanced,
  prepareHedronLoanLiquidate,
  prepareHedronLoanLiquidateBid,
  prepareHedronLoanLiquidateExit,
  prepareHedronLoanPayment,
  prepareHedronLoanPayoff,
  prepareHedronMintInstanced,
  prepareHedronMintNative,
  prepareHedronProofOfBenevolence,
  prepareHsimHexStakeDetokenize,
  prepareHsimHexStakeEnd,
  prepareHsimHexStakeStart,
  prepareHsimHexStakeTokenize,
  prepareHsimHsiTransfer,
} from "../chain/hedron";
import {
  fetchHedronCurrentDay,
  fetchHsimHsiList,
  formatHdrnWeiHuman,
  HDRN_TOKEN,
  type HsimHsiRow,
} from "../chain/hedronReads";
import { HEX_TOKEN } from "../chain/hexGlobal";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { HsiDeskChecklist } from "./HsiDeskChecklist";
import { HedronHubStrip } from "./HedronHubStrip";
import { publishOnChainReality } from "../modules/reality";
import { TxRiskStrip } from "./TxRiskStrip";

type Op =
  | "hsimStart"
  | "hsimEnd"
  | "hsimTokenize"
  | "hsimDetokenize"
  | "hsiTransfer"
  | "mintNative"
  | "mintInstanced"
  | "claimNative"
  | "claimInstanced"
  | "loanInstanced"
  | "loanPayment"
  | "loanPayoff"
  | "loanLiquidate"
  | "loanLiquidateBid"
  | "loanLiquidateExit"
  | "proofOfBenevolence";

const HSI_OPS: Op[] = [
  "hsimEnd",
  "hsimTokenize",
  "hsiTransfer",
  "mintInstanced",
  "claimInstanced",
  "loanInstanced",
  "loanPayment",
  "loanPayoff",
  "loanLiquidate",
];

const OP_FACE: { id: Op; label: string }[] = [
  { id: "hsimStart", label: "HSIM start" },
  { id: "hsimEnd", label: "HSIM end" },
  { id: "hsimTokenize", label: "Tokenize" },
  { id: "hsimDetokenize", label: "Detokenize" },
  { id: "hsiTransfer", label: "HSI transfer" },
  { id: "mintNative", label: "Mint native" },
  { id: "mintInstanced", label: "Mint HSI" },
  { id: "claimNative", label: "Claim native" },
  { id: "claimInstanced", label: "Claim HSI" },
  { id: "loanInstanced", label: "Loan open" },
  { id: "loanPayment", label: "Loan pay" },
  { id: "loanPayoff", label: "Loan payoff" },
  { id: "loanLiquidate", label: "Liquidate" },
  { id: "loanLiquidateBid", label: "Liq bid" },
  { id: "loanLiquidateExit", label: "Liq exit" },
  { id: "proofOfBenevolence", label: "HDRN burn" },
];

export function HedronPanel() {
  const flow = useClearSignFlow();
  const { address, rpcUrl } = useDesk();
  const [hsiRows, setHsiRows] = useState<HsimHsiRow[]>([]);
  const [hsiListErr, setHsiListErr] = useState<string | null>(null);
  const [hsiCount, setHsiCount] = useState<number | null>(null);
  const [hdrnDay, setHdrnDay] = useState<number | null>(null);
  const [op, setOp] = useState<Op>("hsimStart");
  const [amountHex, setAmountHex] = useState("10000");
  const [lengthDays, setLengthDays] = useState("365");
  const [stakeIndex, setStakeIndex] = useState("0");
  const [stakeId, setStakeId] = useState("1");
  const [hsiIndex, setHsiIndex] = useState("0");
  const [hsiAddress, setHsiAddress] = useState("");
  const [hsiStarter, setHsiStarter] = useState<string>(HEDRON_CONTRACTS.hsim);
  const [tokenId, setTokenId] = useState("0");
  const [currentHolder, setCurrentHolder] = useState("");
  const [newHolder, setNewHolder] = useState("");
  const [loanOwner, setLoanOwner] = useState("");
  const [liquidationId, setLiquidationId] = useState("0");
  const [liquidationBid, setLiquidationBid] = useState("0");
  const [hdrnBurnWei, setHdrnBurnWei] = useState("1000000000000000000");

  useEffect(() => {
    let cancel = false;
    setHdrnDay(null);
    publishOnChainReality("hex-hedron", false);
    void fetchHedronCurrentDay(rpcUrl).then((r) => {
      if (cancel) return;
      setHdrnDay(r.ok ? r.day : null);
      publishOnChainReality("hex-hedron", r.ok);
    });
    return () => {
      cancel = true;
    };
  }, [rpcUrl]);

  useEffect(() => {
    setHsiRows([]);
    setHsiCount(null);
    setHsiListErr(null);
    if (!address) return;
    let cancel = false;
    void fetchHsimHsiList(rpcUrl, address as Address).then((r) => {
      if (cancel) return;
      if (!r.ok) {
        setHsiRows([]);
        setHsiCount(null);
        setHsiListErr(r.error);
        return;
      }
      setHsiListErr(null);
      setHsiCount(r.count);
      setHsiRows(r.rows);
    });
    return () => {
      cancel = true;
    };
  }, [address, rpcUrl]);

  const arm = useCallback(() => {
    let plan;
    switch (op) {
      case "hsimStart":
        plan = prepareHsimHexStakeStart({ amountHex, lengthDays });
        break;
      case "hsimEnd":
        plan = prepareHsimHexStakeEnd({ hsiIndex, hsiAddress });
        break;
      case "hsimTokenize":
        plan = prepareHsimHexStakeTokenize({ hsiIndex, hsiAddress });
        break;
      case "hsimDetokenize":
        plan = prepareHsimHexStakeDetokenize({ tokenId });
        break;
      case "hsiTransfer":
        plan = prepareHsimHsiTransfer({
          currentHolder,
          hsiIndex,
          hsiAddress,
          newHolder,
        });
        break;
      case "mintNative":
        plan = prepareHedronMintNative({ stakeIndex, stakeId });
        break;
      case "mintInstanced":
        plan = prepareHedronMintInstanced({ hsiIndex, hsiAddress });
        break;
      case "claimNative":
        plan = prepareHedronClaimNative({ stakeIndex, stakeId });
        break;
      case "claimInstanced":
        plan = prepareHedronClaimInstanced({
          hsiIndex,
          hsiAddress,
          hsiStarterAddress: hsiStarter,
        });
        break;
      case "loanInstanced":
        plan = prepareHedronLoanInstanced({ hsiIndex, hsiAddress });
        break;
      case "loanPayment":
        plan = prepareHedronLoanPayment({ hsiIndex, hsiAddress });
        break;
      case "loanPayoff":
        plan = prepareHedronLoanPayoff({ hsiIndex, hsiAddress });
        break;
      case "loanLiquidate":
        plan = prepareHedronLoanLiquidate({
          owner: loanOwner,
          hsiIndex,
          hsiAddress,
        });
        break;
      case "loanLiquidateBid":
        plan = prepareHedronLoanLiquidateBid({ liquidationId, liquidationBid });
        break;
      case "loanLiquidateExit":
        plan = prepareHedronLoanLiquidateExit({ hsiIndex, liquidationId });
        break;
      case "proofOfBenevolence":
        plan = prepareHedronProofOfBenevolence({ amountWei: hdrnBurnWei });
        break;
    }
    if (plan && "error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [
    amountHex,
    currentHolder,
    flow,
    hdrnBurnWei,
    hsiAddress,
    hsiIndex,
    hsiStarter,
    lengthDays,
    liquidationBid,
    liquidationId,
    loanOwner,
    newHolder,
    op,
    stakeId,
    stakeIndex,
    tokenId,
  ]);

  const needsNative = op === "mintNative" || op === "claimNative";
  const needsHsi = HSI_OPS.includes(op);
  const needsHsiIndexOnly = op === "loanLiquidateExit";
  const needsClaimStarter = op === "claimInstanced";

  return (
    <div className="hedron nodrag">
      <HedronHubStrip />
      <HsiDeskChecklist lane="hedron" />
      <div className="hint law">
        Hedron {HEDRON_CONTRACTS.hedron.slice(0, 8)}… · HSIM{" "}
        {HEDRON_CONTRACTS.hsim.slice(0, 8)}…
        {hdrnDay != null ? ` · HDRN day ${hdrnDay}` : ""}
        {hsiCount != null ? ` · HSI ${hsiCount}` : ""}
      </div>
      <div className="hint law">Mint and stake are separate writes — not one button</div>
      {hsiListErr ? (
        <div className="hint warn">HSI list · {hsiListErr}</div>
      ) : hsiCount === 0 ? (
        <div className="hint">No HSI on this wallet</div>
      ) : hsiRows.length > 0 ? (
        <details>
          <summary>Choose HSI ({hsiRows.length})</summary>
          <ul className="hex-stake-rows">
          {hsiRows.map((row) => (
            <li key={`${row.index}-${row.address}`}>
              <button
                type="button"
                onClick={() => {
                  setHsiIndex(String(row.index));
                  setHsiAddress(row.address);
                }}
              >
                #{row.index} {row.address.slice(0, 8)}…{row.address.slice(-4)}
              </button>
            </li>
          ))}
          </ul>
        </details>
      ) : address ? (
        <div className="hint">HSI · reading…</div>
      ) : (
        <div className="hint">HSI · connect to list this wallet</div>
      )}
      <div className="hint">Write · {op}</div>
      <div className="cs-fold-grid hedron-op-grid" role="group" aria-label="Hedron writes">
        {OP_FACE.map((row) => (
          <button
            key={row.id}
            type="button"
            className={op === row.id ? "primary" : undefined}
            aria-pressed={op === row.id}
            onClick={() => {
              setOp(row.id);
              flow.cancel();
            }}
            title={row.id}
          >
            {row.label}
          </button>
        ))}
      </div>
      <div className="hint fine">
        {needsNative
          ? "Native mint/claim · no HSI address"
          : needsHsi
            ? "HSI fields · index / address"
            : needsHsiIndexOnly
              ? "Liquidation exit · id only"
              : "HSIM / burn · see fields below"}
      </div>
      {op === "hsimStart" ? (
        <>
          <label className="hint">
            HEX amount
            <input
              value={amountHex}
              onChange={(e) => setAmountHex(e.target.value)}
            />
          </label>
          <label className="hint">
            Stake days
            <input
              value={lengthDays}
              onChange={(e) => setLengthDays(e.target.value)}
            />
          </label>
        </>
      ) : null}
      {op === "hsimDetokenize" ? (
        <label className="hint">
          HSI NFT token id
          <input value={tokenId} onChange={(e) => setTokenId(e.target.value)} />
        </label>
      ) : null}
      {op === "hsiTransfer" ? (
        <>
          <label className="hint">
            Current holder
            <input
              value={currentHolder}
              onChange={(e) => setCurrentHolder(e.target.value)}
              placeholder="0x…"
            />
          </label>
          <label className="hint">
            New holder
            <input
              value={newHolder}
              onChange={(e) => setNewHolder(e.target.value)}
              placeholder="0x…"
            />
          </label>
        </>
      ) : null}
      {needsNative ? (
        <>
          <label className="hint">
            HEX stake index
            <input
              value={stakeIndex}
              onChange={(e) => setStakeIndex(e.target.value)}
            />
          </label>
          <label className="hint">
            Stake id (uint40)
            <input value={stakeId} onChange={(e) => setStakeId(e.target.value)} />
          </label>
        </>
      ) : null}
      {needsHsi || needsHsiIndexOnly ? (
        <>
          <label className="hint">
            HSI index
            <input
              value={hsiIndex}
              onChange={(e) => setHsiIndex(e.target.value)}
            />
          </label>
          {needsHsi ? (
            <label className="hint">
              HSI contract address
              <input
                value={hsiAddress}
                onChange={(e) => setHsiAddress(e.target.value)}
                placeholder="0x…"
              />
            </label>
          ) : null}
        </>
      ) : null}
      {op === "loanLiquidate" ? (
        <label className="hint">
          Loan owner (borrower)
          <input
            value={loanOwner}
            onChange={(e) => setLoanOwner(e.target.value)}
            placeholder="0x…"
          />
        </label>
      ) : null}
      {op === "loanLiquidateBid" ? (
        <>
          <label className="hint">
            Liquidation id
            <input
              value={liquidationId}
              onChange={(e) => setLiquidationId(e.target.value)}
            />
          </label>
          <label className="hint">
            Bid (wei)
            <input
              value={liquidationBid}
              onChange={(e) => setLiquidationBid(e.target.value)}
            />
          </label>
        </>
      ) : null}
      {op === "loanLiquidateExit" ? (
        <label className="hint">
          Liquidation id
          <input
            value={liquidationId}
            onChange={(e) => setLiquidationId(e.target.value)}
          />
        </label>
      ) : null}
      {needsClaimStarter ? (
        <label className="hint">
          HSI starter (claimInstanced)
          <input
            value={hsiStarter}
            onChange={(e) => setHsiStarter(e.target.value)}
          />
        </label>
      ) : null}
      {op === "proofOfBenevolence" ? (
        <label className="hint">
          HDRN burn (wei)
          <input
            value={hdrnBurnWei}
            onChange={(e) => setHdrnBurnWei(e.target.value)}
          />
        </label>
      ) : null}
      <button type="button" onClick={arm}>
        Preview
      </button>
      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <TxRiskStrip
            tokenAddress={op === "hsimStart" ? HEX_TOKEN : HDRN_TOKEN}
            amountHuman={
              op === "proofOfBenevolence"
                ? formatHdrnWeiHuman(hdrnBurnWei)
                : op === "hsimStart"
                  ? amountHex
                  : null
            }
            fromAddress={address}
            trustedAddresses={[HEDRON_CONTRACTS.hedron, HEDRON_CONTRACTS.hsim]}
          />
          <div className="title-row" style={{ gap: 6 }}>
            <button
              type="button"
              disabled={!flow.canBroadcast || flow.phase === "signing"}
              onClick={(event) => void flow.confirm(event.nativeEvent)}
            >
              {flow.phase === "signing" ? flow.signingFace ?? "Signing…" : "Confirm"}
            </button>
            <button type="button" disabled={flow.phase === "signing"} onClick={flow.cancel}>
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
    </div>
  );
}
