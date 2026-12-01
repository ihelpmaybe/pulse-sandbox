/** Hedron + HSIM — ABI-first clear-sign (shelf node). */
import { useCallback, useState } from "react";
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
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { HsiDeskChecklist } from "./HsiDeskChecklist";
import { HedronHubStrip } from "./HedronHubStrip";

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

export function HedronPanel() {
  const flow = useClearSignFlow();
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
      </div>
      <label className="hint">
        Write
        <select value={op} onChange={(e) => setOp(e.target.value as Op)}>
          <option value="hsimStart">HSIM hexStakeStart</option>
          <option value="hsimEnd">HSIM hexStakeEnd</option>
          <option value="hsimTokenize">HSIM hexStakeTokenize</option>
          <option value="hsimDetokenize">HSIM hexStakeDetokenize</option>
          <option value="hsiTransfer">HSIM hsiTransfer</option>
          <option value="mintNative">Hedron mintNative</option>
          <option value="mintInstanced">Hedron mintInstanced</option>
          <option value="claimNative">Hedron claimNative</option>
          <option value="claimInstanced">Hedron claimInstanced</option>
          <option value="loanInstanced">Hedron loanInstanced</option>
          <option value="loanPayment">Hedron loanPayment</option>
          <option value="loanPayoff">Hedron loanPayoff</option>
          <option value="loanLiquidate">Hedron loanLiquidate</option>
          <option value="loanLiquidateBid">Hedron loanLiquidateBid</option>
          <option value="loanLiquidateExit">Hedron loanLiquidateExit</option>
          <option value="proofOfBenevolence">Hedron proofOfBenevolence</option>
        </select>
      </label>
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
          <div className="title-row" style={{ gap: 6 }}>
            <button
              type="button"
              disabled={!flow.canBroadcast || flow.phase === "signing"}
              onClick={() => void flow.confirm()}
            >
              {flow.phase === "signing" ? "Signing…" : "Confirm"}
            </button>
            <button type="button" onClick={flow.cancel}>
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