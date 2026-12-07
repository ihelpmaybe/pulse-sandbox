/** Equal paste UI for optional partner API keys — session-local, never phoned home by the shell. */
import { useState } from "react";
import {
  clearDeskApiKeys,
  readDeskApiKeys,
  writeDeskApiKey,
  type DeskApiKeySlot,
} from "../desk/deskApiKeys";

export function DeskApiKeysFold() {
  const [rows, setRows] = useState<DeskApiKeySlot[]>(() => readDeskApiKeys());
  return (
    <details className="nodrag desk-api-keys">
      <summary>API keys (optional · local)</summary>
      <p className="hint">
        Same paste UI for every user. Keys stay in this browser session. The desk shell does not upload them.
      </p>
      {rows.map((row) => (
        <label key={row.id} className="hint" style={{ display: "block", marginTop: 6 }}>
          {row.label}
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={row.value}
            placeholder="paste key…"
            onChange={(event) => setRows(writeDeskApiKey(row.id, event.target.value))}
          />
        </label>
      ))}
      <button
        type="button"
        className="nodrag"
        style={{ marginTop: 8 }}
        onClick={() => setRows(clearDeskApiKeys())}
      >
        Clear keys this session
      </button>
    </details>
  );
}
