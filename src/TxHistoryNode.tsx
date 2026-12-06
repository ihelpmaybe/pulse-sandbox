/**
 * History — recent txs from Blockscout + personal desk notes per hash.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  useStore,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useDesk } from "./desk/DeskContext";
import {
  explorerAddressUrl,
  explorerTxUrl,
  fetchBlockscoutDeskSnapshot,
  type BlockscoutTxRow,
} from "./lib/blockscout";
import { allowNow } from "./lib/polite";
import { getTxDeskNote, setTxDeskNote } from "./lib/txHistoryNotes";
import { PULSECHAIN } from "./modules/pulsechain";
import { TREZOR_FROM_ID, type TrezorHopNodeData } from "./modules/trezor-hop";
import {
  TX_HISTORY_ID,
  TX_HISTORY_MODULE,
  defaultTxHistoryNodeData,
  type TxHistoryNodeData,
} from "./modules/tx-history";

export type { TxHistoryNodeData };
export type TxHistoryFlowNode = Node<TxHistoryNodeData, "tx-history">;

function shortAddr(raw: string): string {
  const s = raw.trim();
  if (s.length < 12) return s || "—";
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}

function resolveWatchAddress(
  override: string,
  fromTreasure: string,
  deskAddress: string | null,
): { address: string; source: string } {
  const o = override.trim();
  if (/^0x[a-fA-F0-9]{40}$/.test(o)) return { address: o, source: "card" };
  if (/^0x[a-fA-F0-9]{40}$/.test(fromTreasure))
    return { address: fromTreasure, source: "Trezor from" };
  if (deskAddress && /^0x[a-fA-F0-9]{40}$/.test(deskAddress))
    return { address: deskAddress, source: "desk signer" };
  return { address: "", source: "none" };
}

export function TxHistoryNode({ data, id }: NodeProps<TxHistoryFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const { address: deskAddress } = useDesk();
  const fromAddr = useStore((s) => {
    const n = s.nodes.find((x) => x.id === TREZOR_FROM_ID);
    return ((n?.data as TrezorHopNodeData | undefined)?.address ?? "").trim();
  });

  const resolved = useMemo(
    () => resolveWatchAddress(data.address || "", fromAddr, deskAddress),
    [data.address, deskAddress, fromAddr],
  );

  const [txs, setTxs] = useState<BlockscoutTxRow[]>([]);
  const [meta, setMeta] = useState("idle");
  const [loading, setLoading] = useState(false);
  const [noteHash, setNoteHash] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [noteTick, setNoteTick] = useState(0);

  const load = useCallback(async () => {
    if (!resolved.address) {
      setTxs([]);
      setMeta("set Trezor from, desk signer, or paste address");
      return;
    }
    if (!allowNow(`tx-hist:${resolved.address}`, 8_000)) return;
    setLoading(true);
    const snap = await fetchBlockscoutDeskSnapshot(resolved.address);
    setLoading(false);
    if (!snap.ok) {
      setTxs([]);
      setMeta(snap.error || "scan failed");
      return;
    }
    setTxs(snap.txs);
    setMeta(
      snap.txError
        ? snap.txError
        : `${snap.txCountLabel} · ${snap.balanceLabel}`,
    );
  }, [resolved.address]);

  useEffect(() => {
    void load();
  }, [load]);

  const openNote = useCallback((hash: string) => {
    setNoteHash(hash);
    setNoteDraft(getTxDeskNote(hash));
  }, []);

  const saveNote = useCallback(() => {
    if (!noteHash) return;
    setTxDeskNote(noteHash, noteDraft);
    setNoteTick((n) => n + 1);
    setNoteHash(null);
  }, [noteDraft, noteHash]);

  return (
    <div className="react-flow__node-tx-history">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || TX_HISTORY_MODULE.label}</div>
        <button
          type="button"
          className="nodrag"
          disabled={loading}
          onClick={() => void load()}
        >
          {loading ? "…" : "Refresh"}
        </button>
      </div>
      <div className="meta">
        {resolved.address ? (
          <>
            <a
              className="nodrag"
              href={explorerAddressUrl(PULSECHAIN.explorer, resolved.address)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`View ${resolved.address} on PulseScan`}
              title={resolved.address}
            >
              {shortAddr(resolved.address)}
            </a>
            {" · "}{resolved.source}
          </>
        ) : "no address"}
      </div>
      <label className="treasure-field nodrag">
        <span className="net-rpc-label">Override</span>
        <input
          className="nodrag nowheel"
          type="text"
          spellCheck={false}
          placeholder="0x… or blank = from / desk"
          value={data.address || ""}
          onChange={(e) => updateNodeData(id, { address: e.target.value })}
          aria-label="History address override"
        />
      </label>
      <div className="hint truncate" title={meta}>
        {meta}
      </div>
      <div className="tx-hist-list nodrag">
        {txs.length === 0 && !loading ? (
          <div className="hint">no recent txs</div>
        ) : (
          txs.map((t) => {
            const deskNote = getTxDeskNote(t.hash);
            void noteTick;
            return (
              <div key={t.hash} className="tx-hist-row">
                <a
                  href={explorerTxUrl(PULSECHAIN.explorer, t.hash)}
                  target="_blank"
                  rel="noreferrer"
                  title={t.hash}
                >
                  {t.short}
                </a>
                <span className="hint">{t.outcome}</span>
                <button
                  type="button"
                  className="nodrag ghost"
                  title="Personal desk note (not on-chain)"
                  onClick={() => openNote(t.hash)}
                >
                  {deskNote ? "note" : "+note"}
                </button>
                {deskNote ? (
                  <span className="hint truncate" title={deskNote}>
                    {deskNote}
                  </span>
                ) : null}
              </div>
            );
          })
        )}
      </div>
      {noteHash ? (
        <div className="tx-hist-note-edit nodrag">
          <div className="hint">Desk note · personal · not on-chain</div>
          <input
            className="nodrag nowheel"
            type="text"
            value={noteDraft}
            placeholder="why this tx…"
            onChange={(e) => setNoteDraft(e.target.value)}
            aria-label="Personal desk note"
          />
          <div className="title-row" style={{ gap: 6 }}>
            <button type="button" className="nodrag primary" onClick={saveNote}>
              Save note
            </button>
            <button
              type="button"
              className="nodrag"
              onClick={() => setNoteHash(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
      <div className="hint">{data.law || TX_HISTORY_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeTxHistoryNode(
  position = { x: 720, y: 820 },
): TxHistoryFlowNode {
  return {
    id: TX_HISTORY_ID,
    type: "tx-history",
    position,
    data: defaultTxHistoryNodeData(),
    deletable: true,
  };
}
