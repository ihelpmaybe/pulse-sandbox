/**
 * Ethereum network card — first-class EVM peer home (CEX land + Omni ETH side).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useDesk } from "./desk/DeskContext";
import { pingHttpRpc, pingHttpRpcWithFailover } from "./lib/rpcPing";
import { allowNow } from "./lib/polite";
import {
  ETH_NETWORK_HTTP_RPCS,
  ETH_NETWORK_ID,
  ETH_NETWORK_MODULE,
  defaultEthNetworkNodeData,
  type EthNetworkNodeData,
} from "./modules/ethereum-network";
import { ensureInjectedChain, getInjectedProvider } from "./wallet/eip1193";

export type { EthNetworkNodeData };
export type EthNetworkFlowNode = Node<EthNetworkNodeData, "network-eth">;

function shortUrl(url: string) {
  try {
    const u = new URL(url);
    return u.host + (u.pathname === "/" ? "" : u.pathname);
  } catch {
    return url;
  }
}

export function EthNetworkNode({ data, id }: NodeProps<EthNetworkFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const { chainId, setDeskChain, setRpcUrl, rpcUrl, addressSource } =
    useDesk();
  const selected = data.selectedUrl || ETH_NETWORK_MODULE.defaultRpcUrl;
  const armed =
    chainId === ETH_NETWORK_MODULE.chainId && rpcUrl === selected;
  const [armHint, setArmHint] = useState<string | null>(null);
  const [line, setLine] = useState("probe…");
  const [probing, setProbing] = useState(false);

  const options = useMemo(
    () =>
      ETH_NETWORK_HTTP_RPCS.map((e) => ({
        url: e.url,
        label: shortUrl(e.url),
      })),
    [],
  );

  const selectRpc = useCallback(
    (url: string) => {
      updateNodeData(id, { selectedUrl: url });
      if (chainId === ETH_NETWORK_MODULE.chainId) setRpcUrl(url);
    },
    [chainId, id, setRpcUrl, updateNodeData],
  );

  const armDesk = useCallback(() => {
    setDeskChain(ETH_NETWORK_MODULE.chainId);
    setRpcUrl(selected);
    setArmHint(null);
    updateNodeData(id, { armCue: null });
    if (addressSource === "injected") {
      const provider = getInjectedProvider();
      if (provider) {
        void ensureInjectedChain(
          ETH_NETWORK_MODULE.chainId,
          selected,
          provider,
        )
          .then(() => {
            setArmHint("Browser wallet switched to Ethereum · desk armed");
          })
          .catch((e) => {
            setArmHint(
              e instanceof Error
                ? e.message
                : "Wallet did not switch to Ethereum — approve the chain switch",
            );
          });
      } else {
        setArmHint("Desk on Ethereum · Connect wallet to sync the extension");
      }
    } else {
      setArmHint("Desk on Ethereum · peer home armed");
    }
  }, [addressSource, id, selected, setDeskChain, setRpcUrl, updateNodeData]);

  const probe = useCallback(async () => {
    if (!allowNow(`eth-net-ping:${selected}`, 12_000)) return;
    setProbing(true);
    const pack = ETH_NETWORK_HTTP_RPCS.map((e) => e.url);
    const r = await pingHttpRpcWithFailover(
      selected,
      ETH_NETWORK_MODULE.chainId,
      pack,
    );
    if (r.ok && r.failover && r.url !== selected) {
      selectRpc(r.url);
      setLine(
        `failover · ${r.latencyMs}ms · #${r.height?.toLocaleString() ?? "?"}`,
      );
    } else if (r.ok) {
      setLine(`${r.latencyMs}ms · #${r.height?.toLocaleString() ?? "?"}`);
    } else {
      const one = await pingHttpRpc(selected, ETH_NETWORK_MODULE.chainId);
      setLine(
        one.ok
          ? `${one.latencyMs}ms · #${one.height?.toLocaleString() ?? "?"}`
          : `unreachable · ${one.error ?? r.error ?? "fail"}`,
      );
    }
    setProbing(false);
  }, [selectRpc, selected]);

  useEffect(() => {
    void probe();
  }, [probe]);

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
      <div className="hint">
        Coinbase withdraw → arm this → OmniBridge → Pulse. Pulse quotes stay on
        the Pulse Network card (Coast / Old Glory skip ETH).
      </div>
      {data.armCue ? (
        <div className="hint warn">{data.armCue}</div>
      ) : null}
      <label className="net-rpc nodrag">
        <span className="net-rpc-label">Endpoint</span>
        <select
          className="nodrag nowheel"
          value={selected}
          onChange={(e) => selectRpc(e.target.value)}
          aria-label="Ethereum network endpoint"
        >
          {options.map((o) => (
            <option key={o.url} value={o.url}>
              {o.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="nodrag"
          disabled={probing}
          onClick={() => void probe()}
        >
          {probing ? "…" : "Probe"}
        </button>
      </label>
      <div className="hint truncate" title={line}>
        {line}
      </div>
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
