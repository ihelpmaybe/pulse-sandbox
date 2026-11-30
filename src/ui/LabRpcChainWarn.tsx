import { useEffect, useState } from "react";
import { armDeskChain } from "../desk/armDeskChain";
import { useDesk } from "../desk/DeskContext";
import { pingHttpRpc } from "../lib/rpcPing";
import { deskChainProfile } from "../modules/desk-chains";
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
  const [rpcChain, setRpcChain] = useState<number | null>(null);
  const [probing, setProbing] = useState(false);
  const [armHint, setArmHint] = useState<string | null>(null);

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
      setRpcChain(null);
      setProbing(false);
      return;
    }
    if (addressSource !== "lab") {
      setRpcChain(null);
      setProbing(false);
      return;
    }
    let cancelled = false;
    setProbing(true);
    setRpcChain(null);
    void pingHttpRpc(rpcUrl, chainId).then((r) => {
      if (cancelled) return;
      setRpcChain(typeof r.chainId === "number" ? r.chainId : null);
      setProbing(false);
    });
    return () => {
      cancelled = true;
    };
  }, [addressSource, rpcUrl, chainId, isPulseHome]);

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

  if (probing) {
    return (
      <div
        className="hint"
        title="Checking which network the desk endpoint reports"
      >
        checking network…
      </div>
    );
  }

  if (rpcChain == null || rpcChain === chainId) {
    return null;
  }

  const live = deskChainProfile(rpcChain);
  return (
    <div className="hint warn">
      Practice money · live network is {live.label} ({rpcChain}) but desk is
      armed for {desk.label} ({chainId}) — quotes may be wrong
    </div>
  );
}
