/**
 * Personal desk notes on tx hashes — local only, not on-chain memos.
 */
const KEY = "pulse-sandbox-tx-notes-v1";

type NoteMap = Record<string, string>;

function readAll(): NoteMap {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const j = JSON.parse(raw) as unknown;
    if (!j || typeof j !== "object") return {};
    const out: NoteMap = {};
    for (const [k, v] of Object.entries(j as Record<string, unknown>)) {
      if (typeof v === "string" && /^0x[a-fA-F0-9]{64}$/.test(k)) {
        out[k.toLowerCase()] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writeAll(map: NoteMap): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    /* quota / private mode */
  }
}

export function getTxDeskNote(hash: string): string {
  const h = hash.trim().toLowerCase();
  if (!h) return "";
  return readAll()[h] ?? "";
}

export function setTxDeskNote(hash: string, note: string): void {
  const h = hash.trim().toLowerCase();
  if (!/^0x[a-f0-9]{64}$/.test(h)) return;
  const map = readAll();
  const trimmed = note.trim();
  if (!trimmed) delete map[h];
  else map[h] = trimmed.slice(0, 280);
  writeAll(map);
}
