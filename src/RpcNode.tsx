import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import {
  DEFAULT_RPC_URL,
  PULSE_RPC_ENDPOINTS,
  type RpcEndpoint,
} from "./modules/rpc-endpoints";
import { pingHttpRpc, type PingResult } from "./lib/rpcPing";
import { useDesk } from "./desk/DeskContext";

export type RpcNodeData = {
  label: string;
  chainId: number;
  selectedUrl: string;
};

export type RpcFlowNode = Node<RpcNodeData, "rpc">;

type Row = RpcEndpoint & { ping?: PingResult };

function shortUrl(url: string) {
  try {
    const u = new URL(url);
    return u.host + (u.pathname === "/" ? "" : u.pathname);
  } catch {
    return url;
  }
}

export function RpcNode({ data, id }: NodeProps<RpcFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const { setRpcUrl } = useDesk();
  const selected = data.selectedUrl || DEFAULT_RPC_URL;
  const [rows, setRows] = useState<Row[]>(() =>
    PULSE_RPC_ENDPOINTS.map((e) => ({ ...e })),
  );
  const [probing, setProbing] = useState(false);

  useEffect(() => {
    setRpcUrl(selected);
  }, [selected, setRpcUrl]);

  const select = useCallback(
    (url: string) => {
      updateNodeData(id, { selectedUrl: url });
      setRpcUrl(url);
    },
    [id, setRpcUrl, updateNodeData],
  );

  const probeAll = useCallback(async () => {
    setProbing(true);
    const next = await Promise.all(
      PULSE_RPC_ENDPOINTS.map(async (ep) => {
        if (ep.kind === "ws") {
          return { ...ep, ping: { ok: false, error: "ws only" } as PingResult };
        }
        const ping = await pingHttpRpc(ep.url, data.chainId);
        return { ...ep, ping };
      }),
    );
    next.sort((a, b) => {
      const la = a.ping?.ok ? (a.ping.latencyMs ?? 99999) : 99999;
      const lb = b.ping?.ok ? (b.ping.latencyMs ?? 99999) : 99999;
      return la - lb;
    });
    setRows(next);
    setProbing(false);
  }, [data.chainId]);

  useEffect(() => {
    void probeAll();
  }, [probeAll]);

  const active = useMemo(
    () => rows.find((r) => r.url === selected),
    [rows, selected],
  );

  return (
    <div className="react-flow__node-rpc">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label}</div>
        <button
          type="button"
          className="nodrag"
          disabled={probing}
          onClick={() => void probeAll()}
        >
          {probing ? "Probing…" : "Probe"}
        </button>
      </div>
      <div className="meta">chainId {data.chainId} · pick a server</div>
      <div
        className="active hint truncate"
        title={
          probing
            ? "Sequential eth_chainId + eth_blockNumber under rpc slot"
            : selected
        }
      >
        active: {shortUrl(selected)}
        {probing
          ? " · probing rpc…"
          : active?.ping?.ok
            ? ` · ${active.ping.latencyMs}ms · #${active.ping.height?.toLocaleString()}`
            : ""}
      </div>
      <div className="rpc-table nodrag nowheel">
        <div className="rpc-head">
          <span>Server</span>
          <span>Height</span>
          <span>Latency</span>
        </div>
        {rows.map((row) => {
          const isSel = row.url === selected;
          const height = row.ping?.height?.toLocaleString() ?? "—";
          const lat =
            row.kind === "ws"
              ? "wss"
              : row.ping?.latencyMs != null
                ? `${(row.ping.latencyMs / 1000).toFixed(3)}s`
                : row.ping?.error
                  ? "fail"
                  : "…";
          return (
            <button
              key={row.url}
              type="button"
              className={`rpc-row${isSel ? " selected" : ""}${row.ping?.ok ? " ok" : ""}`}
              title={row.url}
              onClick={() => select(row.url)}
            >
              <span className="rpc-url">{shortUrl(row.url)}</span>
              <span>{height}</span>
              <span>{lat}</span>
            </button>
          );
        })}
      </div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makePulseRpcNode(position = { x: 320, y: 80 }): RpcFlowNode {
  return {
    id: "rpc-pulsechain",
    type: "rpc",
    position,
    data: {
      label: "PulseChain RPC",
      chainId: 369,
      selectedUrl: DEFAULT_RPC_URL,
    },
    deletable: false,
  };
}
