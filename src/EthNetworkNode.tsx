/**
 * Ethereum network card — first-class EVM peer home (CEX land + Omni ETH side).
 */
import { useCallback, useState } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { armDeskChain } from "./desk/armDeskChain";
import { useDesk } from "./desk/DeskContext";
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
  const { chainId, setDeskChain, setRpcUrl, addressSource } = useDesk();
  const selected = data.selectedUrl || ETH_NETWORK_MODULE.defaultRpcUrl;
  const armed = chainId === ETH_NETWORK_MODULE.chainId;
  const [armHint, setArmHint] = useState<string | null>(null);
  const health = useRpcHealth(
    selected,
    ETH_NETWORK_MODULE.chainId,
    "eth-net-health",
  );

  const armDesk = useCallback(() => {
    setArmHint(null);
    updateNodeData(id, { armCue: null });
    void armDeskChain({
      chainId: ETH_NETWORK_MODULE.chainId,
      setDeskChain,
      setRpcUrl,
      rpcUrl: selected,
      addressSource,
      label: "Ethereum",
    }).then((r) => {
      setArmHint(r.hint);
    });
  }, [addressSource, id, selected, setDeskChain, setRpcUrl, updateNodeData]);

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
          Desk · RPC · wallet prompt = Ethereum (1). Pulse quotes are stopped.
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
        title="Sets desk to Ethereum (chain 1) + endpoint. Browser wallet gets a switch prompt when connected."
      >
        {armed ? "Desk on Ethereum" : "Arm desk · Ethereum"}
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
