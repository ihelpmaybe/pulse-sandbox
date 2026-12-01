/**
 * Optional update remind — never silent. User clicks Reload.
 */
import { useEffect, useState } from "react";
import {
  applyWaitingUpdate,
  onUpdateAvailable,
  UPDATE_EVENT,
} from "../registerSw";

export function DeskUpdateChip() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const unsub = onUpdateAvailable(() => setReady(true));
    const onEvt = () => setReady(true);
    window.addEventListener(UPDATE_EVENT, onEvt);
    return () => {
      unsub();
      window.removeEventListener(UPDATE_EVENT, onEvt);
    };
  }, []);

  if (!ready) return null;

  return (
    <div
      className="desk-update-chip nodrag"
      title="New desk build ready — optional. Nothing changes until you reload."
    >
      <span className="desk-update-label">Update available</span>
      <button type="button" className="primary" onClick={() => applyWaitingUpdate()}>
        Reload
      </button>
      <button type="button" className="ghost" onClick={() => setReady(false)}>
        Later
      </button>
    </div>
  );
}
