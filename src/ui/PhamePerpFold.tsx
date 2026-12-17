/** PHAME PositionRouter — verified open/close/cancel clear-sign. */
import { useCallback, useEffect, useRef, useState } from "react";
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
  const cancelFlow = flow.cancel;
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
        const r = await digPhameRouterFace();
        if (cancel || "error" in r) return;
        setWriteHint(formatPhameDigFace(r));
      } catch {
        // Keep static write summary fallback when metadata lookup fails.
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    const first = path.split(",")[0]?.trim() ?? "";
    setPosLine(null);
    setPosErr(null);
    if (!address || !isAddress(address) || !isAddress(first) || !isAddress(indexToken.trim())) {
      return;
    }
    let cancel = false;
    void fetchPhamePositionFace(
      rpcUrl,
      address as Address,
      getAddress(first),
      getAddress(indexToken.trim()),
      isLong === "true",
    )
      .then((r) => {
        if (cancel) return;
        if (!r.ok) {
          setPosLine(null);
          setPosErr(r.error);
          return;
        }
        setPosErr(null);
        setPosLine(r.none ? "none" : r.line);
      })
      .catch(() => {
        if (!cancel) setPosErr("Position read failed. Check the desk RPC.");
      });
    return () => {
      cancel = true;
    };
  }, [address, indexToken, isLong, path, rpcUrl]);

  const arm = useCallback(() => {
    if (flow.phase === "signing") return;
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
    <details open className="phame-perp-fold nodrag">
      <summary>PHAME perp (PositionRouter)</summary>
      <div className="hint law">
        PositionRouter · {PHAME_POSITION_ROUTER.slice(0, 10)}…{PHAME_POSITION_ROUTER.slice(-4)}
      </div>
      <div className="hint fine">
        Enter the path, price limit and execution fee from PHAME. {writeHint}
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
      <div
        className="cs-fold-grid nodrag"
        onChange={() => {
          if (flow.phase !== "signing") cancelFlow();
        }}
      >
        <label>
          Op
          <select
            value={op}
            disabled={flow.phase === "signing"}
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
                disabled={flow.phase === "signing"}
                onChange={(e) => setPath(e.target.value)}
                placeholder="0x,0x,…"
              />
            </label>
            <label>
              indexToken
              <input
                value={indexToken}
                disabled={flow.phase === "signing"}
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
              disabled={flow.phase === "signing"}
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
                disabled={flow.phase === "signing"}
                onChange={(e) => setMinOut(e.target.value)}
                placeholder="wei"
              />
            </label>
            <label>
              sizeDelta
              <input
                value={sizeDelta}
                disabled={flow.phase === "signing"}
                onChange={(e) => setSizeDelta(e.target.value)}
                placeholder="wei"
              />
            </label>
            <label>
              Position side
              <select
                value={isLong}
                disabled={flow.phase === "signing"}
                onChange={(e) => setIsLong(e.target.value)}
              >
                <option value="true">Long</option>
                <option value="false">Short</option>
              </select>
            </label>
            <label>
              acceptablePrice
              <input
                value={acceptablePrice}
                disabled={flow.phase === "signing"}
                onChange={(e) => setAcceptablePrice(e.target.value)}
                placeholder="paste"
              />
            </label>
            <label>
              executionFee
              <input
                value={executionFee}
                disabled={flow.phase === "signing"}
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
              disabled={flow.phase === "signing"}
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
                disabled={flow.phase === "signing"}
                onChange={(e) => setCollateralDelta(e.target.value)}
                placeholder="wei"
              />
            </label>
            <label>
              receiver
              <input
                value={receiver}
                disabled={flow.phase === "signing"}
                onChange={(e) => setReceiver(e.target.value)}
                placeholder="0x…"
              />
            </label>
            <label>
              Withdraw native PLS
              <select
                value={withdrawEth}
                disabled={flow.phase === "signing"}
                onChange={(e) => setWithdrawEth(e.target.value)}
              >
                <option value="false">No</option>
                <option value="true">Yes</option>
              </select>
            </label>
          </>
        ) : null}
        {(op === "cancelIncrease" || op === "cancelDecrease") && (
          <>
            <label>
              requestKey
              <input
                value={requestKey}
                disabled={flow.phase === "signing"}
                onChange={(e) => setRequestKey(e.target.value)}
                placeholder="bytes32"
              />
            </label>
            <label>
              feeReceiver
              <input
                value={feeReceiver}
                disabled={flow.phase === "signing"}
                onChange={(e) => setFeeReceiver(e.target.value)}
                placeholder="0x…"
              />
            </label>
          </>
        )}
      </div>
      <button
        type="button"
        className="nodrag"
        disabled={flow.phase === "signing"}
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
    </details>
  );
}
