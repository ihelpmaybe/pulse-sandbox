import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  isFullDeskCatalogLoaded,
  isKnownDeskChain,
  loadFullDeskChains,
} from "./modules/desk-chains";

import { PULSE_TEST_CHAIN_ID } from "./chain/testMarket";
import { deskMainnetDexWaitHint } from "./desk/deskStripCue";
import { armDeskChain } from "./desk/armDeskChain";
import { PULSECHAIN } from "./modules/pulsechain";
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
    pulseRpcUrl,
    setDeskChain,
    isPulseHome,
    addressSource,
  } = useDesk();
  const [chainQuery, setChainQuery] = useState("");
  const [showTestnets, setShowTestnets] = useState(false);
  const [fullCatalog, setFullCatalog] = useState(false);
  const [catalogRev, setCatalogRev] = useState(0);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [homeHint, setHomeHint] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const mountedRef = useRef(true);
  const switchSeqRef = useRef(0);

  const profile = useMemo(() => {
    if (catalogRev < 0) return deskChainProfile(chainId);
    return deskChainProfile(chainId);
  }, [catalogRev, chainId]);
  const selected = rpcUrl || profile.defaultRpcUrl;

  const needFullCatalog = fullCatalog || !isKnownDeskChain(chainId);

  useEffect(() => {
    if (!needFullCatalog || isFullDeskCatalogLoaded()) return;
    let active = true;
    setCatalogLoading(true);
    setCatalogError(null);
    void loadFullDeskChains()
      .then(() => {
        if (!active) return;
        setCatalogRev((rev) => rev + 1);
      })
      .catch(() => {
        if (!active) return;
        setCatalogError("Failed to load full EVM catalog.");
      })
      .finally(() => {
        if (!active) return;
        setCatalogLoading(false);
      });
    return () => {
      active = false;
    };
  }, [needFullCatalog]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const chainChoices = useMemo(() => {
    if (catalogRev < 0) return [];
    return filterDeskChains(chainQuery, {
      includeTestnets: showTestnets,
      fullCatalog,
      limit: fullCatalog ? 100 : 8,
    });
  }, [catalogRev, chainQuery, showTestnets, fullCatalog]);

  const pulseTestInList = chainChoices.some(
    (c) => c.chainId === PULSE_TEST_CHAIN_ID,
  );
  const showMainnetDexWait =
    chainId === PULSE_TEST_CHAIN_ID || (showTestnets && pulseTestInList);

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
      const seq = ++switchSeqRef.current;
      setHomeHint(null);
      setSwitching(true);
      const nextRpc =
        next === PULSECHAIN.chainId
          ? pulseRpcUrl
          : deskChainProfile(next).defaultRpcUrl || selected;
      void armDeskChain({
        chainId: next,
        setDeskChain,
        rpcUrl: nextRpc,
        addressSource,
        label: deskChainProfile(next).label,
      })
        .then((r) => {
          if (!mountedRef.current || switchSeqRef.current !== seq) return;
          setHomeHint(r.hint);
        })
        .finally(() => {
          if (!mountedRef.current || switchSeqRef.current !== seq) return;
          setSwitching(false);
        });
    },
    [addressSource, chainId, pulseRpcUrl, selected, setDeskChain],
  );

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

      <div className="net-rpc nodrag">
        <span className="net-rpc-label">
          {fullCatalog
            ? catalogLoading
              ? "Loading full EVM catalog…"
              : `Full EVM catalog · ${DESK_CHAINS.length} (not day-one product)`
            : "Pulse + Ethereum · no every-L2 sprawl"}
        </span>
        {catalogLoading ? (
          <span className="hint" role="status">Loading EVM chain catalog…</span>
        ) : null}
        {catalogError ? (
          <span className="hint warn" role="status">{catalogError}</span>
        ) : null}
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
          value={chainId}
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
        {chainChoices.length === 0 && (
          <span className="hint" role="status">No matching networks. The current network stays selected.</span>
        )}
      </div>
      <label className="hint nodrag" style={{ display: "flex", gap: 6 }}>
        <input
          type="checkbox"
          checked={showTestnets}
          onChange={(e) => setShowTestnets(e.target.checked)}
        />
        Show testnets
      </label>
      {showMainnetDexWait ? (
        <p
          className="hint warn"
          role="status"
          title={deskMainnetDexWaitHint.title}
        >
          {deskMainnetDexWaitHint.text}
        </p>
      ) : null}
      <label className="hint nodrag" style={{ display: "flex", gap: 6 }}>
        <input
          type="checkbox"
          checked={fullCatalog}
          onChange={(e) => setFullCatalog(e.target.checked)}
        />
        Show full EVM catalog (advanced)
      </label>
      {!fullCatalog ? (
        <p className="hint">
          Day-one arms are Pulse home and Ethereum exit. Other L2s stay opt-in.
        </p>
      ) : null}

      <div className="meta">
        chainId <strong>{chainId}</strong> · {profile.currency}
        {!isPulseHome ? (
          <span className="hint"> · PulseChain modules use chain 369</span>
        ) : null}
      </div>
      {!isPulseHome ? (
        <button
          type="button"
          className="nodrag primary"
          disabled={switching}
          title="Restore PulseChain (369) on the desk and request a browser wallet switch"
          onClick={() => selectChain(PULSECHAIN.chainId)}
        >
          {switching ? "Switching…" : "Back to PulseChain"}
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
