import { useCallback, useEffect, useState } from "react";
import {
  omniPendingStore,
  pendingPhaseLabel,
  type OmniPendingMessageRow,
} from "../lib/omniPendingMessages";

type Props = {
  activeBurnTx?: string;
  onSelect: (burnTx: string) => void;
};

export function OmniPendingMessagesList({ activeBurnTx, onSelect }: Props) {
  const [rows, setRows] = useState<OmniPendingMessageRow[]>(() => omniPendingStore.list());

  const refresh = useCallback(() => {
    setRows(omniPendingStore.list());
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key.includes("omni-pending")) refresh();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refresh]);

  if (!rows.length) {
    return (
      <div className="hint">
        Pending messages · none saved yet (paste a Pulse burn tx to track claim progress)
      </div>
    );
  }

  return (
    <details className="nodrag omni-pending-list">
      <summary className="hint">
        Pending messages · {rows.length} saved burn{rows.length === 1 ? "" : "s"}
      </summary>
      <ul className="hint" style={{ listStyle: "none", padding: 0, margin: "6px 0 0" }}>
        {rows.map((row) => {
          const active =
            activeBurnTx?.trim().toLowerCase() === row.burnTx.toLowerCase();
          return (
            <li
              key={row.burnTx}
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 6,
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <button
                type="button"
                className={active ? "primary" : undefined}
                onClick={() => onSelect(row.burnTx)}
                title={row.burnTx}
              >
                {row.burnTx.slice(0, 10)}…{row.burnTx.slice(-4)}
              </button>
              <span className={row.phase === "ready" ? "addr-live" : "warn"}>
                {pendingPhaseLabel(row.phase)}
              </span>
              {row.messageIdPreview ? (
                <span className="hint">msg {row.messageIdPreview}</span>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  omniPendingStore.remove(row.burnTx);
                  refresh();
                }}
              >
                Remove
              </button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

/** Call after upsert/remove so open lists refresh in the same tab. */
export function notifyOmniPendingListChanged(): void {
  window.dispatchEvent(new StorageEvent("storage", { key: "pulse-sandbox-omni-pending-v1" }));
}