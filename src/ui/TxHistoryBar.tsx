/**
 * Topbar History — Blockscout recent txs + personal desk notes (not a map module).
 */
import { useCallback, useEffect, useState } from "react";
import { useDesk } from "../desk/DeskContext";
import {
  explorerTxUrl,
  fetchBlockscoutDeskSnapshot,
  type BlockscoutTxRow,
} from "../lib/blockscout";
import { allowNow } from "../lib/polite";
import { getTxDeskNote, setTxDeskNote } from "../lib/txHistoryNotes";
import { PULSECHAIN } from "../modules/pulsechain";

function shortAddr(raw: string): string {
  const s = raw.trim();
  if (s.length < 12) return s || "—";
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}

export function TxHistoryBar() {
  const { address } = useDesk();
  const [open, setOpen] = useState(false);
  const [txs, setTxs] = useState<BlockscoutTxRow[]>([]);
  const [meta, setMeta] = useState("");
  const [loading, setLoading] = useState(false);
  const [noteHash, setNoteHash] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [noteTick, setNoteTick] = useState(0);

  const load = useCallback(async () => {
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
      setTxs([]);
      setMeta("set desk address first");
      return;
    }
    if (!allowNow(`tx-hist-bar:${address}`, 8_000)) return;
    setLoading(true);
    const snap = await fetchBlockscoutDeskSnapshot(address);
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
  }, [address]);

  useEffect(() => {
    if (!open) return;
    void load();
  }, [open, load]);

  const saveNote = useCallback(() => {
    if (!noteHash) return;
    setTxDeskNote(noteHash, noteDraft);
    setNoteTick((n) => n + 1);
    setNoteHash(null);
  }, [noteDraft, noteHash]);

  return (
    <details
      className="topbar-tx-history"
      open={open}
      onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
    >
      <summary title="Recent txs · personal desk notes (not on-chain)">
        History
      </summary>
      <div className="topbar-tx-history-body">
        <div className="topbar-tx-history-head">
          <span className="hint">
            {address ? shortAddr(address) : "no address"}
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={() => void load()}
          >
            {loading ? "…" : "Refresh"}
          </button>
        </div>
        <div className="hint truncate" title={meta}>
          {meta || "—"}
        </div>
        <div className="topbar-tx-hist-list">
          {txs.length === 0 && !loading ? (
            <div className="hint">no recent txs</div>
          ) : (
            txs.map((t) => {
              void noteTick;
              const deskNote = getTxDeskNote(t.hash);
              return (
                <div key={t.hash} className="topbar-tx-hist-row">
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
                    className="ghost"
                    title="Personal desk note (not on-chain)"
                    onClick={() => {
                      setNoteHash(t.hash);
                      setNoteDraft(getTxDeskNote(t.hash));
                    }}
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
          <div className="topbar-tx-note-edit">
            <div className="hint">Desk note · personal · not on-chain</div>
            <input
              type="text"
              value={noteDraft}
              placeholder="why this tx…"
              onChange={(e) => setNoteDraft(e.target.value)}
              aria-label="Personal desk note"
            />
            <div className="topbar-tx-note-actions">
              <button type="button" className="primary" onClick={saveNote}>
                Save note
              </button>
              <button type="button" onClick={() => setNoteHash(null)}>
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </details>
  );
}
