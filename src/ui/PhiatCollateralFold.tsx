/** Phiat — enable / disable reserve as collateral. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Address } from "viem";
import { preparePhiatSetCollateral, WPLS } from "../chain/phiat";
import { PULSE_COINS } from "../modules/coins";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

const COLLATERAL_ASSETS = PULSE_COINS.filter(
  (c) => c.id === "wpls" || c.id === "hex" || c.id === "plsx",
).slice(0, 6);

export function PhiatCollateralFold() {
  const { address, rpcUrl } = useDesk();
  const flow = useClearSignFlow();
  const cancelFlow = flow.cancel;
  const [tokenId, setTokenId] = useState("wpls");
  const [useAsCollateral, setUseAsCollateral] = useState(true);
  const prevRpcRef = useRef(rpcUrl);

  const token = useMemo(
    () => COLLATERAL_ASSETS.find((c) => c.id === tokenId) ?? COLLATERAL_ASSETS[0],
    [tokenId],
  );

  useEffect(() => {
    if (prevRpcRef.current === rpcUrl) return;
    prevRpcRef.current = rpcUrl;
    cancelFlow();
  }, [rpcUrl, cancelFlow]);

  const arm = useCallback(() => {
    if (flow.phase === "signing") return;
    if (!address) {
      flow.setError("Set signer — Practice money or Wallet");
      return;
    }
    const asset = (token?.address ?? WPLS) as Address;
    flow.arm(
      preparePhiatSetCollateral({ asset, useAsCollateral }),
    );
  }, [address, flow, token, useAsCollateral]);

  const signing = flow.phase === "signing";

  return (
    <details className="phiat-collateral nodrag">
      <summary>Collateral flag · reserve</summary>
      <label className="hint">
        Asset
        <select
          value={tokenId}
          disabled={signing}
          onChange={(e) => {
            if (!signing) cancelFlow();
            setTokenId(e.target.value);
          }}
        >
          {COLLATERAL_ASSETS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.symbol}
            </option>
          ))}
        </select>
      </label>
      <label className="hint">
        Use as collateral
        <select
          value={useAsCollateral ? "yes" : "no"}
          disabled={signing}
          onChange={(e) => {
            if (!signing) cancelFlow();
            setUseAsCollateral(e.target.value === "yes");
          }}
        >
          <option value="yes">Enable</option>
          <option value="no">Disable</option>
        </select>
      </label>
      <button type="button" disabled={signing} onClick={arm}>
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