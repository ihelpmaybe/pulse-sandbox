/** Liquid Loans — redeem USDL for PLS collateral (VaultManager). */
import { useCallback, useEffect, useRef, useState } from "react";
import { LL_CONTRACTS, prepareLlRedeemUsdl } from "../chain/liquidLoans";
import { fetchLlRedemptionFirstHint } from "../chain/liquidLoansHints";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

export function LiquidLoansRedeemFold() {
  const flow = useClearSignFlow();
  const cancelFlow = flow.cancel;
  const { address, chainId, rpcUrl } = useDesk();
  const [usdl, setUsdl] = useState("1000");
  const [hintLine, setHintLine] = useState<string | null>(null);
  const [readErr, setReadErr] = useState<string | null>(null);
  const [arming, setArming] = useState(false);

  const mountedRef = useRef(true);
  const armEpochRef = useRef(0);
  const prevRpcRef = useRef(rpcUrl);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      armEpochRef.current += 1;
    };
  }, []);

  useEffect(() => {
    armEpochRef.current += 1;
    setHintLine(null);
    setReadErr(null);
    setArming(false);
    if (prevRpcRef.current !== rpcUrl) {
      prevRpcRef.current = rpcUrl;
      cancelFlow();
    }
  }, [address, chainId, rpcUrl, cancelFlow]);

  const arm = useCallback(async () => {
    if (flow.phase === "signing") return;
    flow.setError("");
    setHintLine(null);
    setReadErr(null);
    const epoch = ++armEpochRef.current;
    setArming(true);

    try {
      const rpc = rpcUrl.trim() || DEFAULT_RPC_URL;
      let firstHint;
      try {
        const hres = await fetchLlRedemptionFirstHint(rpc);
        if (!mountedRef.current || armEpochRef.current !== epoch) return;
        if (hres.ok) {
          firstHint = hres.hint;
          setHintLine(
            `firstRedemptionHint ${hres.hint.slice(0, 8)}… (SortedVaults.getLast)`,
          );
        } else {
          setReadErr(
            `Redemption hint · ${hres.error} · arming with first hint 0x0`,
          );
        }
      } catch (e) {
        if (!mountedRef.current || armEpochRef.current !== epoch) return;
        const msg = e instanceof Error ? e.message : String(e);
        setReadErr(`Redemption hint · RPC failed · ${msg} · arming with 0x0`);
      }

      if (!mountedRef.current || armEpochRef.current !== epoch) return;
      const plan = prepareLlRedeemUsdl({
        amountUsdl: usdl,
        firstRedemptionHint: firstHint,
      });
      if (plan && "error" in plan) {
        flow.setError(plan.error);
        return;
      }
      flow.arm(plan);
    } catch (e) {
      if (!mountedRef.current || armEpochRef.current !== epoch) return;
      flow.setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (mountedRef.current && armEpochRef.current === epoch) {
        setArming(false);
      }
    }
  }, [flow, rpcUrl, usdl]);

  const signing = flow.phase === "signing";

  return (
    <details className="liquid-loans-redeem nodrag">
      <summary>Redeem USDL · PLS collateral</summary>
      <div className="hint law">
        VaultManager {LL_CONTRACTS.vaultManager.slice(0, 8)}… · burns USDL ·
        receives PLS · partial hints 0x0 (desk default)
      </div>
      {readErr ? <div className="hint warn">{readErr}</div> : null}
      {hintLine ? <div className="hint addr-live">{hintLine}</div> : null}
      <label className="hint">
        USDL to redeem
        <input
          value={usdl}
          disabled={signing}
          onChange={(e) => {
            setUsdl(e.target.value);
            if (!signing) {
              armEpochRef.current += 1;
              setArming(false);
              setHintLine(null);
              setReadErr(null);
              cancelFlow();
            }
          }}
        />
      </label>
      <button type="button" onClick={() => void arm()} disabled={arming || signing}>
        {arming ? "Reading hint…" : "Preview redeem"}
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
      {flow.txHashes.length > 0 ? (
        <div className="hint">
          tx {flow.txHashes.map((h) => h.slice(0, 10)).join(" · ")}…
        </div>
      ) : null}
    </details>
  );
}