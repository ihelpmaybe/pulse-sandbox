import { useEffect, useState } from "react";
import { armDeskChain } from "../desk/armDeskChain";
import { useDesk } from "../desk/DeskContext";
import { pingHttpRpc } from "../lib/rpcPing";
import { deskChainProfile } from "../modules/desk-chains";
import { isLocalRpc, LAB_ANVIL_SCRIPT } from "../modules/rpc-endpoints";
import { PULSE_TEST_CHAIN_ID } from "../chain/testMarket";
import { PULSECHAIN } from "../modules/pulsechain";

/**
 * Warn when desk arm / live endpoint is wrong for Pulse modules
 * (DEX, LP, ProveX fee reads). Practice mismatch + peer-home off-Pulse.
 */
export function LabRpcChainWarn() {
  const {
    addressSource,
    rpcUrl,
    chainId,
    isPulseHome,
    setDeskChain,
  } = useDesk();
  const desk = deskChainProfile(chainId);
  const [liveChain, setLiveChain] = useState<number | null>(null);
  const [rpcUnreachable, setRpcUnreachable] = useState(false);
  const [probing, setProbing] = useState(false);
  const [armHint, setArmHint] = useState<string | null>(null);
  const [copyHint, setCopyHint] = useState<string | null>(null);

  const armPulse = () => {
    setArmHint(null);
    void armDeskChain({
      chainId: PULSECHAIN.chainId,
      setDeskChain,
      addressSource,
      label: "PulseChain",
    }).then((r) => {
      if (r.wallet === "failed" || r.wallet === "no-provider") {
        setArmHint(r.hint);
      } else {
        setArmHint(null);
      }
    });
  };

  useEffect(() => {
    if (!rpcUrl || (addressSource !== "lab" && isPulseHome)) {
      setLiveChain(null);
      setRpcUnreachable(false);
      setProbing(false);
      return;
    }
    if (addressSource !== "lab") {
      setLiveChain(null);
      setRpcUnreachable(false);
      setProbing(false);
      return;
    }
    let cancelled = false;
    setProbing(true);
    void pingHttpRpc(rpcUrl, chainId).then((r) => {
      if (cancelled) return;
      const reported =
        typeof r.chainId === "number" ? r.chainId : null;
      if (reported != null) {
        setLiveChain(reported);
        setRpcUnreachable(false);
      } else if (!r.ok) {
        setRpcUnreachable(true);
      } else {
        setRpcUnreachable(false);
      }
      setProbing(false);
    });
    return () => {
      cancelled = true;
    };
  }, [addressSource, rpcUrl, chainId, isPulseHome]);

  const copyAnvil = () => {
    void navigator.clipboard.writeText(LAB_ANVIL_SCRIPT).then(
      () => {
        setCopyHint("Anvil script path copied");
        window.setTimeout(() => setCopyHint(null), 2000);
      },
      () => setCopyHint("copy failed"),
    );
  };

  const chainMismatch =
    liveChain != null && liveChain !== chainId;

  const mismatchBanner = chainMismatch ? (
    <div className="hint warn">
      Practice money · live network is {deskChainProfile(liveChain).label} (
      {liveChain}) but desk is armed for {desk.label} ({chainId}) — quotes may
      be wrong
      {probing ? (
        <span className="hint" title="Rechecking endpoint">
          {" "}
          · rechecking…
        </span>
      ) : null}
    </div>
  ) : null;

  if (!isPulseHome) {
    const onTest = chainId === PULSE_TEST_CHAIN_ID;
    return (
      <div className="hint warn">
        This card quotes Pulse mainnet. The desk is on {desk.label}.
        {onTest ? " Switching leaves the test market." : ""}
        <div className="swap-actions" style={{ marginTop: 6 }}>
          <button
            type="button"
            className="primary nodrag"
            onClick={armPulse}
          >
            Switch to PulseChain
          </button>
        </div>
        {armHint ? <div className="hint warn">{armHint}</div> : null}
      </div>
    );
  }

  if (addressSource !== "lab") {
    return null;
  }

  if (chainMismatch) {
    return mismatchBanner;
  }

  if (probing && liveChain == null && !rpcUnreachable) {
    return (
      <div
        className="hint"
        title="Checking which network the desk endpoint reports"
      >
        checking network…
      </div>
    );
  }

  if (rpcUnreachable && isLocalRpc(rpcUrl)) {
    return (
      <div className="hint warn">
        :8545 down — start Lite compose <strong>or</strong>{" "}
        <code>{LAB_ANVIL_SCRIPT}</code> (-KeepAnvil). Same socket; desk never
        auto-starts. Clear-sign smoke:{" "}
        <code>npm run smoke:anvil-clearsign</code>.
        <div className="swap-actions" style={{ marginTop: 6 }}>
          <button type="button" className="nodrag" onClick={copyAnvil}>
            Copy Anvil script
          </button>
        </div>
        {copyHint ? <div className="hint">{copyHint}</div> : null}
      </div>
    );
  }

  return null;
}