import { useCallback, useEffect, useRef, useState } from "react";
import { formatAgeLabel } from "./ui/useQuoteGate";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { useDesk } from "./desk/DeskContext";
import { ExplorerContracts } from "./ui/ExplorerContracts";
import { ExplorerReplayRequest } from "./ui/ExplorerReplayRequest";
import {
  explorerAddressUrl,
  explorerBlockUrl,
  explorerTxUrl,
  fetchBlockscoutDeskSnapshot,
  type BlockscoutTxRow,
} from "./lib/blockscout";
import {
  fetchRecentBlockHashes,
  type RecentBlockHashRow,
} from "./lib/explorerRecentBlocks";
import { rpcCall } from "./lib/rpcCall";
import { readExplorerReceipt } from "./lib/explorerReceipt";
import { PULSE_EXPLORER } from "./modules/explorer";
import { isAddress, type Address } from "viem";
import { runHexStakesDeskPreset } from "./chain/hexStakes";

export type ExplorerNodeData = {
  label: string;
  role: string;
  origin: string;
  chainId: number;
  law: string;
};

export type ExplorerFlowNode = Node<ExplorerNodeData, "explorer">;

type Status = "checking" | "up" | "down";

function ReceiptRead({ rpcUrl, hash }: { rpcUrl: string; hash: string }) {
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  async function read() {
    setBusy(true);
    setSummary("");
    try {
      setSummary(await readExplorerReceipt(rpcUrl, hash));
    } catch {
      setSummary("Could not read the transaction receipt.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button type="button" className="nodrag" disabled={busy} onClick={() => void read()}>
        {busy ? "Reading receipt…" : "Decode receipt"}
      </button>
      <span role="status">{summary}</span>
    </>
  );
}

function WalletStakeRead({
  address,
  rpcUrl,
  chainId,
}: {
  address: Address;
  rpcUrl: string;
  chainId: number;
}) {
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  async function read() {
    setBusy(true);
    setResult("");
    try {
      const stakes = await runHexStakesDeskPreset(rpcUrl, address, chainId);
      setResult(stakes.ok ? stakes.label : stakes.error);
    } catch {
      setResult("Could not read HEX stakes from the desk RPC.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="hint nodrag">
      <button type="button" disabled={busy} onClick={() => void read()}>
        {busy ? "Reading HEX stakes…" : "Read wallet HEX stakes"}
      </button>
      <span role="status">{result}</span>
    </div>
  );
}

export function ExplorerNode({ data }: NodeProps<ExplorerFlowNode>) {
  const { address, rpcUrl, chainId } = useDesk();
  const [status, setStatus] = useState<Status>("checking");
  const [deskBalance, setDeskBalance] = useState<string | null>(null);
  const [deskTxCount, setDeskTxCount] = useState<string | null>(null);
  const [deskTxs, setDeskTxs] = useState<BlockscoutTxRow[] | null>(null);
  const [recentContracts, setRecentContracts] = useState<{ owner: string; contracts: Address[] } | null>(null);
  const [deskScanHint, setDeskScanHint] = useState<string | null>(null);
  const [originProbe, setOriginProbe] = useState<string | null>(null);
  const [blockHeight, setBlockHeight] = useState<string | null>(null);
  const [latestBlockNum, setLatestBlockNum] = useState<number | null>(null);
  const [blockCopied, setBlockCopied] = useState(false);
  const [blockMinedAt, setBlockMinedAt] = useState<number | null>(null);
  const [blockReadAt, setBlockReadAt] = useState<number | null>(null);
  const [recentBlocks, setRecentBlocks] = useState<RecentBlockHashRow[]>([]);
  const [stalePulse, setStalePulse] = useState(false);
  const prevBlockStaleRef = useRef(false);
  const [tick, setTick] = useState(0);

  const BLOCK_STALE_SEC = 45;

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const recheck = useCallback(async () => {
    setStatus("checking");
    setOriginProbe(null);
    // Latest block number + timestamp via rpc-proxy (coalesced).
    void (async () => {
      const block = await rpcCall<{ timestamp?: string; number?: string }>(
        rpcUrl,
        "eth_getBlockByNumber",
        ["latest", false],
      );
      setBlockReadAt(Date.now());
      if (!block.ok || !block.result?.number) {
        setBlockHeight(null);
        setBlockMinedAt(null);
        setLatestBlockNum(null);
        setRecentBlocks([]);
        return;
      }
      const n = Number.parseInt(block.result.number, 16);
      const ts = block.result.timestamp
        ? Number.parseInt(block.result.timestamp, 16)
        : NaN;
      setLatestBlockNum(Number.isFinite(n) ? n : null);
      setBlockHeight(Number.isFinite(n) ? `block ${n.toLocaleString()}` : null);
      setBlockMinedAt(
        Number.isFinite(ts) ? ts * 1000 : null,
      );
      if (Number.isFinite(n)) {
        const hashes = await fetchRecentBlockHashes(rpcUrl, n, 3);
        setRecentBlocks(hashes);
      } else {
        setRecentBlocks([]);
      }
    })();
    try {
      const r = await fetch("/explorer-probe", { method: "GET" });
      if (r.ok) {
        setStatus("up");
        setOriginProbe(`scan.pulsechain.com · HTTP ${r.status}`);
        return;
      }
      setStatus(r.status < 500 ? "up" : "down");
      setOriginProbe(`origin probe HTTP ${r.status}`);
    } catch (e) {
      setStatus("down");
      setOriginProbe(e instanceof Error ? e.message : "origin unreachable");
    }
  }, [rpcUrl]);

  useEffect(() => {
    void recheck();
  }, [recheck]);

  useEffect(() => {
    let cancelled = false;
    setDeskBalance(null);
    setDeskTxCount(null);
    setDeskTxs(null);
    setRecentContracts(null);
    if (!address) {
      setDeskScanHint(null);
      return;
    }
    setDeskScanHint("loading scan…");
    void fetchBlockscoutDeskSnapshot(address).then((snap) => {
      if (cancelled) return;
      if (!snap.ok) {
        setDeskBalance(null);
        setDeskTxCount(null);
        setDeskTxs(null);
        setDeskScanHint(snap.error);
        return;
      }
      setDeskBalance(snap.balanceLabel);
      setDeskTxCount(snap.txError ? null : snap.txCountLabel);
      setDeskTxs(snap.txs);
      if (!snap.tokenTransferError) {
        const contracts = snap.tokenTransfers
          .filter((row) => !row.dustSuspect)
          .map((row) => row.tokenAddress)
          .filter((value): value is Address => isAddress(value));
        setRecentContracts({ owner: address, contracts: [...new Set(contracts)] });
      }
      const partial = [snap.balanceError, snap.txError].filter(Boolean).join(" · ");
      setDeskScanHint(partial.length > 0 ? partial : null);
    });
    return () => {
      cancelled = true;
    };
  }, [address]);

  const copyLatestBlock = useCallback(async () => {
    if (latestBlockNum == null) return;
    const text = String(latestBlockNum);
    try {
      await navigator.clipboard.writeText(text);
      setBlockCopied(true);
      window.setTimeout(() => setBlockCopied(false), 1200);
    } catch {
      /* ignore */
    }
  }, [latestBlockNum]);

  const open = useCallback(() => {
    const target = address
      ? explorerAddressUrl(data.origin, address)
      : data.origin;
    window.open(target, "_blank", "noopener,noreferrer");
  }, [data.origin, address]);

  const statusLabel =
    status === "checking"
      ? "checking…"
      : status === "up"
        ? `reachable · chainId ${data.chainId}`
        : "scan unreachable (or blocked)";

  const blockAgeSec =
    blockMinedAt != null
      ? Math.max(0, Math.floor((Date.now() - blockMinedAt) / 1000))
      : null;
  const blockStale =
    blockAgeSec != null && blockAgeSec > BLOCK_STALE_SEC;
  void tick;

  useEffect(() => {
    if (blockStale && !prevBlockStaleRef.current) {
      setStalePulse(true);
      const id = window.setTimeout(() => setStalePulse(false), 1200);
      prevBlockStaleRef.current = true;
      return () => window.clearTimeout(id);
    }
    if (!blockStale) prevBlockStaleRef.current = false;
  }, [blockStale]);

  const blockLine =
    blockHeight != null
      ? [
          blockHeight,
          blockMinedAt != null
            ? `mined ${formatAgeLabel(blockMinedAt)}`
            : null,
          blockStale ? "stale" : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : null;

  return (
    <div className={`react-flow__node-explorer status-${status}`}>
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label}</div>
        <button type="button" className="nodrag" onClick={() => void recheck()}>
          Recheck
        </button>
      </div>
      <div className="meta">{data.role}</div>
      <button type="button" className="nodrag primary" onClick={open}>
        {address ? "View address on PulseScan" : "Open PulseScan"}
      </button>
      <div className={`status status-${status}`}>{statusLabel}</div>
      <ExplorerContracts
        origin={data.origin}
        recent={recentContracts && recentContracts.owner === address ? recentContracts.contracts : []}
      />
      {blockLine ? (
        <div
          className={`meta explorer-block-row${blockStale ? " explorer-block-stale" : ""}${stalePulse ? " explorer-block-stale-pulse" : ""}`}
          title={
            blockReadAt != null
              ? `read ${formatAgeLabel(blockReadAt)} · eth_getBlockByNumber latest`
              : "eth_getBlockByNumber latest"
          }
        >
          <span>{blockLine}</span>
          {latestBlockNum != null ? (
            <button
              type="button"
              className="nodrag explorer-copy-block"
              onClick={() => void copyLatestBlock()}
              title="Copy latest block number"
              aria-label="Copy latest block number"
            >
              {blockCopied ? "copied" : "copy #"}
            </button>
          ) : null}
        </div>
      ) : null}
      {recentBlocks.length > 0 ? (
        <div className="hint explorer-recent-blocks" style={{ display: "grid", gap: 2 }}>
          {recentBlocks.map((b) => (
            <a
              key={b.hash}
              className="truncate"
              href={explorerBlockUrl(data.origin, b.hash)}
              target="_blank"
              rel="noopener noreferrer"
              title={b.hash}
            >
              #{b.number.toLocaleString()} · {b.short}
            </a>
          ))}
        </div>
      ) : null}
      {originProbe && status !== "checking" ? (
        <div className="hint">{originProbe}</div>
      ) : null}
      {address ? (
        <>
          <div className="hint truncate" title={address}>
            desk {address}
          </div>
          {deskBalance ? (
            <div className="meta">{deskBalance}</div>
          ) : null}
          {deskTxCount ? <div className="meta">{deskTxCount}</div> : null}
          {deskTxs && deskTxs.length > 0 ? (
            <div className="hint" style={{ display: "grid", gap: 2 }}>
              {deskTxs.map((tx) => (
                <div key={tx.hash}>
                  <a
                    className="truncate"
                    href={explorerTxUrl(data.origin, tx.hash)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={tx.hash}
                  >
                    {tx.short}
                  </a>
                  {chainId === data.chainId && (
                    <>
                      <ReceiptRead key={rpcUrl} rpcUrl={rpcUrl} hash={tx.hash} />
                      <ExplorerReplayRequest chainId={chainId} hash={tx.hash} />
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : deskTxs?.length === 0 && !deskScanHint ? (
            <div className="hint">no recent txs on scan</div>
          ) : null}
          {deskScanHint ? <div className="hint">{deskScanHint}</div> : null}
          {chainId === PULSE_EXPLORER.chainId && isAddress(address) && (
            <WalletStakeRead
              key={`${rpcUrl}:${address}`}
              address={address}
              rpcUrl={rpcUrl}
              chainId={chainId}
            />
          )}
        </>
      ) : (
        <div className="hint">set desk address to load scan</div>
      )}
      <div className="hint truncate" title={data.origin}>
        {data.origin}
      </div>
      <div className="hint">{data.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeExplorerNode(
  position = { x: 40, y: 400 },
): ExplorerFlowNode {
  return {
    id: "pulse-explorer",
    type: "explorer",
    position,
    data: {
      label: PULSE_EXPLORER.label,
      role: PULSE_EXPLORER.role,
      origin: PULSE_EXPLORER.origin,
      chainId: PULSE_EXPLORER.chainId,
      law: PULSE_EXPLORER.law,
    },
    deletable: false,
  };
}
