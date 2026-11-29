import { useEffect, useState } from "react";
import { useDesk } from "../desk/DeskContext";
import { pingHttpRpc } from "../lib/rpcPing";
import { deskChainProfile } from "../modules/desk-chains";
import { PULSECHAIN } from "../modules/pulsechain";
import { ensureInjectedChain, getInjectedProvider } from "../wallet/eip1193";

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

  const armPulse = () => {
    const pulseRpc = deskChainProfile(PULSECHAIN.chainId).defaultRpcUrl;
    setDeskChain(PULSECHAIN.chainId);
    if (addressSource === "injected" && pulseRpc) {
      const provider = getInjectedProvider();
      if (provider) {
        void ensureInjectedChain(
          PULSECHAIN.chainId,
          pulseRpc,
          provider,
        ).catch(() => {
          /* desk armed anyway */
        });
      }
    }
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
    return (
      <div className="hint warn">
        Desk on {desk.label} — Pulse swaps / LP need PulseChain
        <div className="swap-actions" style={{ marginTop: 6 }}>
          <button
            type="button"
            className="primary nodrag"
            onClick={armPulse}
          >
            Arm PulseChain
          </button>
        </div>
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
