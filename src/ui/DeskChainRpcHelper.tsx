import { useEffect, useState } from "react";
import { useDesk } from "../desk/DeskContext";
import { pingHttpRpc } from "../lib/rpcPing";

type Props = {
  requiredChainId: number;
  requiredLabel: string;
  switchUrl: string;
  hideWhenOk?: boolean;
};

/**
 * Probe desk RPC vs required chain — one-click switch for OmniBridge / ETH legs.
 */
export function DeskChainRpcHelper({
  requiredChainId,
  requiredLabel,
  switchUrl,
  hideWhenOk = true,
}: Props) {
  const { rpcUrl, setRpcUrl, setDeskChain, chainId } = useDesk();
  const [rpcChain, setRpcChain] = useState<number | null>(null);
  const [probing, setProbing] = useState(false);

  useEffect(() => {
    if (!rpcUrl) {
      setRpcChain(null);
      setProbing(false);
      return;
    }
    let cancelled = false;
    setProbing(true);
    setRpcChain(null);
    void pingHttpRpc(rpcUrl, requiredChainId).then((r) => {
      if (cancelled) return;
      setRpcChain(typeof r.chainId === "number" ? r.chainId : null);
      setProbing(false);
    });
    return () => {
      cancelled = true;
    };
  }, [requiredChainId, rpcUrl]);

  const switchDesk = () => {
    setDeskChain(requiredChainId);
    setRpcUrl(switchUrl);
  };

  if (probing) {
    return (
      <div className="hint" title="eth_chainId on active desk RPC">
        probing desk RPC…
      </div>
    );
  }

  if (rpcChain === requiredChainId && chainId === requiredChainId) {
    return hideWhenOk ? null : (
      <div className="hint">
        Desk · chainId {requiredChainId} ({requiredLabel}) ok
      </div>
    );
  }

  return (
    <div className="hint warn omni-desk-rpc-warn">
      Desk is chainId {chainId}
      {rpcChain != null && rpcChain !== chainId
        ? ` (RPC reports ${rpcChain})`
        : ""}
      . This step needs <strong>{requiredLabel}</strong> (chainId{" "}
      {requiredChainId}) before Confirm.
      <span className="title-row" style={{ gap: 6, marginTop: 6 }}>
        <button type="button" onClick={switchDesk}>
          Switch desk → {requiredLabel}
        </button>
      </span>
    </div>
  );
}
