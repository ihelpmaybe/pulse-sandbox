/**
 * Ethereum network card — first-class EVM peer home (CEX land + Omni ETH side).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { armDeskChain } from "./desk/armDeskChain";
import { useDesk } from "./desk/DeskContext";
import { DEFAULT_DESK_CHAIN_ID } from "./modules/desk-chains";
import { rpcHealthLabel, useRpcHealth } from "./lib/useRpcHealth";
import {
  ETH_NETWORK_ID,
  ETH_NETWORK_MODULE,
  defaultEthNetworkNodeData,
  type EthNetworkNodeData,
} from "./modules/ethereum-network";

export type { EthNetworkNodeData };
export type EthNetworkFlowNode = Node<EthNetworkNodeData, "network-eth">;

export function EthNetworkNode({ data, id }: NodeProps<EthNetworkFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const { chainId, pulseRpcUrl, setDeskChain, setRpcUrl, addressSource } = useDesk();
  const selected = data.selectedUrl || ETH_NETWORK_MODULE.defaultRpcUrl;
  const armed = chainId === ETH_NETWORK_MODULE.chainId;
  const [armHint, setArmHint] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const mountedRef = useRef(true);
  const switchSeqRef = useRef(0);
  const health = useRpcHealth(
    selected,
    ETH_NETWORK_MODULE.chainId,
    "eth-net-health",
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const armDesk = useCallback(() => {
    const seq = ++switchSeqRef.current;
    setArmHint(null);
    setSwitching(true);
    updateNodeData(id, { armCue: null });
    void armDeskChain({
      chainId: armed ? DEFAULT_DESK_CHAIN_ID : ETH_NETWORK_MODULE.chainId,
      setDeskChain,
      rpcUrl: armed ? pulseRpcUrl : selected,
      ...(armed ? {} : { setRpcUrl }),
      addressSource,
      label: armed ? "PulseChain" : "Ethereum",
    })
      .then((r) => {
        if (!mountedRef.current || switchSeqRef.current !== seq) return;
        setArmHint(r.hint);
      })
      .finally(() => {
        if (!mountedRef.current || switchSeqRef.current !== seq) return;
        setSwitching(false);
      });
  }, [armed, addressSource, id, pulseRpcUrl, selected, setDeskChain, setRpcUrl, updateNodeData]);

  return (
    <div className="react-flow__node-network react-flow__node-network-eth">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || ETH_NETWORK_MODULE.label}</div>
        <a
          className="hint nodrag net-explorer"
          href={data.explorer || ETH_NETWORK_MODULE.explorer}
          target="_blank"
          rel="noreferrer"
        >
          explorer
        </a>
      </div>
      <div className="meta">
        chainId <strong>{ETH_NETWORK_MODULE.chainId}</strong> · Ethereum ·
        CEX/Omni hop (not Pulse home)
        {armed ? <span className="hint"> · desk on ETH</span> : null}
      </div>
      <div className="hint" title={selected}>
        {rpcHealthLabel(health, ETH_NETWORK_MODULE.chainId)}
      </div>
      {armed ? (
        <div className="hint warn">
          Desk on Ethereum (1). Return to PulseChain to resume Pulse quotes.
        </div>
      ) : (
        <div className="hint">
          Coinbase withdraw → arm this → OmniBridge → Pulse. Pulse quotes stay on
          the Pulse Network card (Coast / Old Glory skip ETH).
        </div>
      )}
      {data.armCue ? (
        <div className="hint warn">{data.armCue}</div>
      ) : null}
      <button
        type="button"
        className={`nodrag${armed ? " primary" : ""}`}
        onClick={armDesk}
        disabled={switching}
        title={armed ? "Restore the desk's PulseChain RPC" : "Use the Ethereum RPC for the bridge or exit leg"}
      >
        {switching ? "Switching…" : armed ? "Return to PulseChain" : "Arm desk · Ethereum"}
      </button>
      {armHint ? <div className="hint warn">{armHint}</div> : null}
      <div className="hint">{data.law || ETH_NETWORK_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeEthNetworkNode(
  position = { x: 400, y: 160 },
): EthNetworkFlowNode {
  return {
    id: ETH_NETWORK_ID,
    type: "network-eth",
    position,
    data: defaultEthNetworkNodeData(),
    deletable: true,
  };
}
