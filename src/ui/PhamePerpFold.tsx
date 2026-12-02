/** PHAME PositionRouter — verified open/close/cancel clear-sign. */
import { useCallback, useEffect, useState } from "react";
import { getAddress, isAddress, type Address } from "viem";
import {
  PHAME_POSITION_ROUTER,
  digPhameRouterFace,
  fetchPhamePositionFace,
  formatPhameDigFace,
  phameTraderWriteSummary,
  preparePhameCancelDecrease,
  preparePhameCancelIncrease,
  preparePhameDecreasePosition,
  preparePhameIncreasePosition,
  preparePhameIncreasePositionEth,
} from "../chain/phame";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type Op =
  | "increase"
  | "increaseEth"
  | "decrease"
  | "cancelIncrease"
  | "cancelDecrease";

export function PhamePerpFold() {
  const flow = useClearSignFlow();
  const { address, rpcUrl } = useDesk();
  const [posLine, setPosLine] = useState<string | null>(null);
  const [posErr, setPosErr] = useState<string | null>(null);
  const [op, setOp] = useState<Op>("increase");
  const [writeHint, setWriteHint] = useState(phameTraderWriteSummary());

  const [path, setPath] = useState("");
  const [indexToken, setIndexToken] = useState("");
  const [amountIn, setAmountIn] = useState("");
  const [minOut, setMinOut] = useState("0");
  const [sizeDelta, setSizeDelta] = useState("");
  const [isLong, setIsLong] = useState("true");
  const [acceptablePrice, setAcceptablePrice] = useState("");
  const [executionFee, setExecutionFee] = useState("");
  const [valueWei, setValueWei] = useState("");
  const [collateralDelta, setCollateralDelta] = useState("");
  const [receiver, setReceiver] = useState("");
  const [withdrawEth, setWithdrawEth] = useState("false");
  const [requestKey, setRequestKey] = useState("");
  const [feeReceiver, setFeeReceiver] = useState("");

  useEffect(() => {
    void (async () => {
      const r = await digPhameRouterFace();
      if ("error" in r) return;
      setWriteHint(formatPhameDigFace(r));
    })();
  }, []);

  useEffect(() => {
    const first = path.split(",")[0]?.trim() ?? "";
    if (!address || !isAddress(first) || !isAddress(indexToken.trim())) {
      setPosLine(null);
      setPosErr(null);
      return;
    }
    let cancel = false;
    void fetchPhamePositionFace(
      rpcUrl,
      address as Address,
      getAddress(first),
      getAddress(indexToken.trim()),
      isLong === "true",
    ).then((r) => {
      if (cancel) return;
      if (!r.ok) {
        setPosLine(null);
        setPosErr(r.error);
        return;
      }
      setPosErr(null);
      setPosLine(r.none ? "none" : r.line);
    });
    return () => {
      cancel = true;
    };
  }, [address, indexToken, isLong, path, rpcUrl]);

  const arm = useCallback(() => {
    let plan;
    if (op === "increase") {
      plan = preparePhameIncreasePosition({
        path,
        indexToken,
        amountIn,
        minOut,
        sizeDelta,
        isLong,
        acceptablePrice,
        executionFee,
        valueWei,
      });
    } else if (op === "increaseEth") {
      plan = preparePhameIncreasePositionEth({
        path,
        indexToken,
        minOut,
        sizeDelta,
        isLong,
        acceptablePrice,
        executionFee,
        valueWei,
      });
    } else if (op === "decrease") {
      plan = preparePhameDecreasePosition({
        path,
        indexToken,
        collateralDelta,
        sizeDelta,
        isLong,
        receiver,
        acceptablePrice,
        minOut,
        executionFee,
        withdrawEth,
      });
    } else if (op === "cancelIncrease") {
      plan = preparePhameCancelIncrease({
        requestKey,
        executionFeeReceiver: feeReceiver,
      });
    } else {
      plan = preparePhameCancelDecrease({
        requestKey,
        executionFeeReceiver: feeReceiver,
      });
    }
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [
    acceptablePrice,
    amountIn,
    collateralDelta,
    executionFee,
    feeReceiver,
    flow,
    indexToken,
    isLong,
    minOut,
    op,
    path,
    receiver,
    requestKey,
    sizeDelta,
    valueWei,
    withdrawEth,
  ]);

  return (
    <details className="phame-perp-fold nodrag">
      <summary>PHAME perp (PositionRouter)</summary>
      <div className="hint law">
        {PHAME_POSITION_ROUTER.slice(0, 10)}…7a2D · verified
      </div>
      <div className="hint fine">
        Paste path + prices from phame.io · W {writeHint}
      </div>
      {posErr ? (
        <div className="hint warn">Position · {posErr}</div>
      ) : posLine === "none" ? (
        <div className="hint">Position · none</div>
      ) : posLine ? (
        <div className="hint addr-live">Position · {posLine}</div>
      ) : (
        <div className="hint">
          Position · path[0] + index + long/short to read this wallet
        </div>
      )}
      <div className="cs-fold-grid nodrag">
        <label>
          Op
          <select
            value={op}
            onChange={(e) => setOp(e.target.value as Op)}
            className="nodrag"
          >
            <option value="increase">createIncreasePosition</option>
            <option value="increaseEth">createIncreasePositionETH</option>
            <option value="decrease">createDecreasePosition</option>
            <option value="cancelIncrease">cancelIncreasePosition</option>
            <option value="cancelDecrease">cancelDecreasePosition</option>
          </select>
        </label>
        {(op === "increase" || op === "increaseEth" || op === "decrease") && (
          <>
            <label>
              path
              <input
                value={path}
                onChange={(e) => setPath(e.target.value)}
                placeholder="0x,0x,…"
              />
            </label>
            <label>
              indexToken
              <input
                value={indexToken}
                onChange={(e) => setIndexToken(e.target.value)}
                placeholder="0x…"
              />
            </label>
          </>
        )}
        {op === "increase" ? (
          <label>
            amountIn
            <input
              value={amountIn}
              onChange={(e) => setAmountIn(e.target.value)}
              placeholder="wei"
            />
          </label>
        ) : null}
        {(op === "increase" || op === "increaseEth" || op === "decrease") && (
          <>
            <label>
              minOut
              <input
                value={minOut}
                onChange={(e) => setMinOut(e.target.value)}
                placeholder="wei"
              />
            </label>
            <label>
              sizeDelta
              <input
                value={sizeDelta}
                onChange={(e) => setSizeDelta(e.target.value)}
                placeholder="wei"
              />
            </label>
            <label>
              isLong
              <input
                value={isLong}
                onChange={(e) => setIsLong(e.target.value)}
                placeholder="true/false"
              />
            </label>
            <label>
              acceptablePrice
              <input
                value={acceptablePrice}
                onChange={(e) => setAcceptablePrice(e.target.value)}
                placeholder="paste"
              />
            </label>
            <label>
              executionFee
              <input
                value={executionFee}
                onChange={(e) => setExecutionFee(e.target.value)}
                placeholder="wei"
              />
            </label>
          </>
        )}
        {(op === "increaseEth" || op === "increase") && (
          <label>
            msg.value
            <input
              value={valueWei}
              onChange={(e) => setValueWei(e.target.value)}
              placeholder="wei"
            />
          </label>
        )}
        {op === "decrease" ? (
          <>
            <label>
              collateralDelta
              <input
                value={collateralDelta}
                onChange={(e) => setCollateralDelta(e.target.value)}
                placeholder="wei"
              />
            </label>
            <label>
              receiver
              <input
                value={receiver}
                onChange={(e) => setReceiver(e.target.value)}
                placeholder="0x…"
              />
            </label>
            <label>
              withdrawETH
              <input
                value={withdrawEth}
                onChange={(e) => setWithdrawEth(e.target.value)}
                placeholder="true/false"
              />
            </label>
          </>
        ) : null}
        {(op === "cancelIncrease" || op === "cancelDecrease") && (
          <>
            <label>
              requestKey
              <input
                value={requestKey}
                onChange={(e) => setRequestKey(e.target.value)}
                placeholder="bytes32"
              />
            </label>
            <label>
              feeReceiver
              <input
                value={feeReceiver}
                onChange={(e) => setFeeReceiver(e.target.value)}
                placeholder="0x…"
              />
            </label>
          </>
        )}
      </div>
      <button type="button" className="nodrag" onClick={() => arm()}>
        Preview plan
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
      {flow.error ? <div className="hint law">{flow.error}</div> : null}
    </details>
  );
}