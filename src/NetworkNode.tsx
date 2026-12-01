import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useDesk } from "./desk/DeskContext";
import {
  DESK_CHAINS,
  deskChainProfile,
  filterDeskChains,
} from "./modules/desk-chains";
import { PULSE_TEST_CHAIN_ID } from "./chain/testMarket";
import { PULSECHAIN } from "./modules/pulsechain";
import { armDeskChain } from "./desk/armDeskChain";
import { ValidatorDepositFold } from "./ui/ValidatorDepositFold";

export type NetworkNodeData = {
  label: string;
  chainId: number;
  currency: string;
  explorer: string;
  selectedUrl: string;
};

export type NetworkFlowNode = Node<NetworkNodeData, "network">;

export function NetworkNode({ id }: NodeProps<NetworkFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const {
    chainId,
    rpcUrl,
    setDeskChain,
    setRpcUrl,
    isPulseHome,
    addressSource,
  } = useDesk();
  const profile = deskChainProfile(chainId);
  const selected = rpcUrl || profile.defaultRpcUrl;
  const [chainQuery, setChainQuery] = useState("");
  const [showTestnets, setShowTestnets] = useState(false);
  const [homeHint, setHomeHint] = useState<string | null>(null);

  const chainChoices = useMemo(
    () =>
      filterDeskChains(chainQuery, {
        includeTestnets: showTestnets,
        limit: 100,
      }),
    [chainQuery, showTestnets],
  );

  useEffect(() => {
    updateNodeData(id, {
      label: profile.label,
      chainId: profile.chainId,
      currency: profile.currency,
      explorer: profile.explorer,
      selectedUrl: selected,
    });
  }, [
    id,
    profile.chainId,
    profile.currency,
    profile.explorer,
    profile.label,
    selected,
    updateNodeData,
  ]);

  const selectChain = useCallback(
    (next: number) => {
      if (next === chainId) return;
      setHomeHint(null);
      const nextRpc = deskChainProfile(next).defaultRpcUrl || selected;
      void armDeskChain({
        chainId: next,
        setDeskChain,
        setRpcUrl,
        rpcUrl: nextRpc,
        addressSource,
        label: deskChainProfile(next).label,
      }).then((r) => {
        setHomeHint(r.hint);
      });
    },
    [addressSource, chainId, selected, setDeskChain, setRpcUrl],
  );

  const selectValue =
    chainChoices.some((c) => c.chainId === chainId) ||
    DESK_CHAINS.some((c) => c.chainId === chainId)
      ? chainId
      : chainId;

  return (
    <div className="react-flow__node-network">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{profile.label}</div>
        {profile.explorer ? (
          <a
            className="hint nodrag net-explorer"
            href={profile.explorer}
            target="_blank"
            rel="noreferrer"
          >
            explorer
          </a>
        ) : null}
      </div>

      <label className="net-rpc nodrag">
        <span className="net-rpc-label">
          Networks · {DESK_CHAINS.length} EVM catalogs
        </span>
        <input
          type="text"
          className="nodrag nowheel"
          value={chainQuery}
          onChange={(e) => setChainQuery(e.target.value)}
          placeholder="Filter name / id / symbol"
          aria-label="Filter chains"
        />
        <select
          className="nodrag nowheel"
          value={selectValue}
          onChange={(e) => selectChain(Number(e.target.value))}
          aria-label="Desk chain"
        >
          {!chainChoices.some((c) => c.chainId === chainId) ? (
            <option value={chainId}>
              {profile.label} · {chainId}
            </option>
          ) : null}
          {chainChoices.map((c) => (
            <option key={c.chainId} value={c.chainId}>
              {c.label} · {c.chainId}
              {c.testnet ? " (test)" : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="hint nodrag" style={{ display: "flex", gap: 6 }}>
        <input
          type="checkbox"
          checked={showTestnets}
          onChange={(e) => setShowTestnets(e.target.checked)}
        />
        Show testnets
      </label>

      <div className="meta">
        chainId <strong>{chainId}</strong> · {profile.currency}
        {!isPulseHome ? (
          <span className="hint"> · not Pulse home</span>
        ) : null}
      </div>
      {!isPulseHome ? (
        <div className="hint warn">
          {chainId === PULSE_TEST_CHAIN_ID
            ? "Pulse DEX, lend, and HEX are mainnet. This chain is the test market. The button below leaves it."
            : "Desk is on another chain — Pulse DEX, lend, and HEX need PulseChain. The button below switches there (the Ethereum card stays for CEX and Omni)."}
        </div>
      ) : null}
      {!isPulseHome ? (
        <button
          type="button"
          className="nodrag primary"
          onClick={() => {
            setHomeHint(null);
            const pulseRpc =
              deskChainProfile(PULSECHAIN.chainId).defaultRpcUrl || selected;
            void armDeskChain({
              chainId: PULSECHAIN.chainId,
              setDeskChain,
              setRpcUrl,
              rpcUrl: pulseRpc,
              addressSource,
              label: "PulseChain",
            }).then((r) => {
              setHomeHint(
                r.wallet === "skipped"
                  ? "Desk · RPC · wallet = PulseChain (369). Pulse quotes run again."
                  : r.hint,
              );
            });
          }}
          title="Switch the desk to PulseChain (369). A connected browser wallet switches too."
        >
          {chainId === PULSE_TEST_CHAIN_ID
            ? "Switch to PulseChain"
            : "Back to PulseChain"}
        </button>
      ) : null}
      {homeHint ? <div className="hint warn">{homeHint}</div> : null}
      {isPulseHome ? <ValidatorDepositFold /> : null}
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makePulseNetworkNode(
  position = { x: 80, y: 160 },
): NetworkFlowNode {
  const pulse = deskChainProfile(PULSECHAIN.chainId);
  return {
    id: "network-pulsechain",
    type: "network",
    position,
    data: {
      label: pulse.label,
      chainId: pulse.chainId,
      currency: pulse.currency,
      explorer: pulse.explorer,
      selectedUrl: pulse.defaultRpcUrl,
    },
    deletable: false,
  };
}

export function makePulseRpcNode(position = { x: 320, y: 80 }) {
  return makePulseNetworkNode(position);
}
