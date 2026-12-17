/** PHUX Vault — guided join + raw swap/join/exit clear-sign. */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Address } from "viem";
import {
  PHUX_ETH_SENTINEL,
  PHUX_ROUTE_FINDER,
  PHUX_SWAP_USERDATA_GAP,
  PHUX_VAULT,
  digPhuxVaultFace,
  formatPhuxDigFace,
  phuxVaultWriteSummary,
} from "../chain/phux";
import { PULSE_COINS } from "../modules/coins";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { useDesk } from "../desk/DeskContext";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { PhuxVaultRawPaste } from "./PhuxVaultRawPaste";
import { TxRiskStrip } from "./TxRiskStrip";
import { usePhuxVaultGuided } from "./usePhuxVaultGuided";

type Op = "swap" | "join" | "exit";

const PHUX_WPLS = PULSE_COINS.find((c) => c.id === "wpls")!.address as Address;

export function PhuxVaultFold() {
  const { rpcUrl, address, chainId } = useDesk();
  const flow = useClearSignFlow();
  const cancelFlow = flow.cancel;
  const [op, setOp] = useState<Op>("join");
  const [writeHint, setWriteHint] = useState(phuxVaultWriteSummary());
  const [guidedLine, setGuidedLine] = useState<string | null>(null);
  const [guidedBusy, setGuidedBusy] = useState(false);

  const [poolId, setPoolId] = useState("");
  const [userData, setUserData] = useState("0x");
  const [kind, setKind] = useState("0");
  const [assetIn, setAssetIn] = useState<string>(PHUX_ETH_SENTINEL);
  const [assetOut, setAssetOut] = useState("");
  const [amount, setAmount] = useState("");
  const [limit, setLimit] = useState("0");
  const [deadline, setDeadline] = useState(() =>
    String(Math.floor(Date.now() / 1000) + 3600),
  );
  const [sender, setSender] = useState("");
  const [recipient, setRecipient] = useState("");
  const [assets, setAssets] = useState("");
  const [amounts, setAmounts] = useState("");
  const [fromInternal, setFromInternal] = useState(false);
  const [toInternal, setToInternal] = useState(false);
  const [valueWei, setValueWei] = useState("");
  const prevRpcRef = useRef(rpcUrl);

  useEffect(() => {
    let cancel = false;
    void (async () => {
      try {
        const r = await digPhuxVaultFace();
        if (cancel || "error" in r) return;
        setWriteHint(formatPhuxDigFace(r));
      } catch {
        // Keep static write summary fallback when metadata lookup fails.
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    setGuidedLine(null);
    if (prevRpcRef.current !== rpcUrl) {
      prevRpcRef.current = rpcUrl;
      cancelFlow();
    }
  }, [address, chainId, rpcUrl, cancelFlow]);

  const guidedSetters = useMemo(
    () => ({
      setOp,
      setPoolId,
      setUserData,
      setKind,
      setAssetIn,
      setAssetOut,
      setAmount,
      setLimit,
      setDeadline,
      setSender,
      setRecipient,
      setAssets,
      setAmounts,
      setFromInternal,
      setToInternal,
      setGuidedLine,
      setGuidedBusy,
    }),
    [],
  );

  const { oneClickGuidedJoin, oneClickGuidedSwap } = usePhuxVaultGuided(
    rpcUrl,
    address,
    flow,
    guidedSetters,
  );

  return (
    <details className="phux-vault-fold nodrag" open>
      <summary>PHUX Vault (guided join / swap)</summary>
      <div className="hint law">
        Vault {PHUX_VAULT.slice(0, 10)}…{PHUX_VAULT.slice(-4)} · Route finder{" "}
        {PHUX_ROUTE_FINDER.slice(0, 8)}…
      </div>
      {op === "swap" ? (
        <div className="hint fine law warn" title="toolGap swap userData">
          {PHUX_SWAP_USERDATA_GAP}
        </div>
      ) : (
        <div className="hint fine law">
          Guided joins preview the pool and token amounts. For exits, enter
          the pool data below.
        </div>
      )}
      <div
        className="title-row"
        style={{ gap: 6, flexWrap: "wrap", marginTop: 4 }}
      >
        <button
          type="button"
          className="nodrag"
          disabled={guidedBusy || flow.phase === "signing"}
          onClick={() => void oneClickGuidedJoin("usdc")}
        >
          Join · USDC pool 0
        </button>
        <button
          type="button"
          className="nodrag"
          disabled={guidedBusy || flow.phase === "signing"}
          onClick={() => void oneClickGuidedJoin("wpls")}
        >
          Join · WPLS pool 0
        </button>
        <button
          type="button"
          className="nodrag"
          disabled={guidedBusy || flow.phase === "signing"}
          onClick={() => void oneClickGuidedSwap("usdc")}
        >
          Swap · USDC pool 0
        </button>
        <button
          type="button"
          className="nodrag"
          disabled={guidedBusy || flow.phase === "signing"}
          onClick={() => void oneClickGuidedSwap("wpls")}
        >
          Swap · WPLS pool 0
        </button>
      </div>
      <div role="status" className="hint fine">
        {guidedBusy ? "Reading pool data…" : guidedLine}
      </div>
      <PhuxVaultRawPaste
        op={op}
        setOp={setOp}
        poolId={poolId}
        setPoolId={setPoolId}
        userData={userData}
        setUserData={setUserData}
        kind={kind}
        setKind={setKind}
        assetIn={assetIn}
        setAssetIn={setAssetIn}
        assetOut={assetOut}
        setAssetOut={setAssetOut}
        amount={amount}
        setAmount={setAmount}
        limit={limit}
        setLimit={setLimit}
        deadline={deadline}
        setDeadline={setDeadline}
        sender={sender}
        setSender={setSender}
        recipient={recipient}
        setRecipient={setRecipient}
        assets={assets}
        setAssets={setAssets}
        amounts={amounts}
        setAmounts={setAmounts}
        fromInternal={fromInternal}
        setFromInternal={setFromInternal}
        toInternal={toInternal}
        setToInternal={setToInternal}
        valueWei={valueWei}
        setValueWei={setValueWei}
        writeHint={writeHint}
        wpls={PHUX_WPLS}
        flow={flow}
      />
      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            manifest={{ chainId: 369, addresses: [PHUX_VAULT, PHUX_ROUTE_FINDER] }}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <TxRiskStrip
            tokenAddress={
              op !== "swap" || assetIn.toLowerCase() === PHUX_ETH_SENTINEL.toLowerCase()
                ? null
                : assetIn || null
            }
            fromAddress={address}
            trustedAddresses={[PHUX_VAULT, PHUX_ROUTE_FINDER]}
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
