/** Liquid Loans — redeem USDL for PLS collateral (VaultManager). */
import { useCallback, useState } from "react";
import { LL_CONTRACTS, prepareLlRedeemUsdl } from "../chain/liquidLoans";
import { fetchLlRedemptionFirstHint } from "../chain/liquidLoansHints";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

export function LiquidLoansRedeemFold() {
  const flow = useClearSignFlow();
  const { rpcUrl } = useDesk();
  const [usdl, setUsdl] = useState("1000");
  const [hintLine, setHintLine] = useState<string | null>(null);
  const [readErr, setReadErr] = useState<string | null>(null);
  const [arming, setArming] = useState(false);

  const arm = useCallback(async () => {
    flow.setError("");
    setHintLine(null);
    setReadErr(null);
    setArming(true);

    const rpc = rpcUrl.trim() || DEFAULT_RPC_URL;
    let firstHint;
    try {
      const hres = await fetchLlRedemptionFirstHint(rpc);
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
      const msg = e instanceof Error ? e.message : String(e);
      setReadErr(`Redemption hint · RPC failed · ${msg} · arming with 0x0`);
    }

    const plan = prepareLlRedeemUsdl({
      amountUsdl: usdl,
      firstRedemptionHint: firstHint,
    });
    setArming(false);
    if (plan && "error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [flow, rpcUrl, usdl]);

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
        <input value={usdl} onChange={(e) => setUsdl(e.target.value)} />
      </label>
      <button type="button" onClick={() => void arm()} disabled={arming}>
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
      {flow.error ? <div className="hint law">{flow.error}</div> : null}
      {flow.txHashes.length > 0 ? (
        <div className="hint">
          tx {flow.txHashes.map((h) => h.slice(0, 10)).join(" · ")}…
        </div>
      ) : null}
    </details>
  );
}