/**
 * The strip used to say "stamp the DEX quotes" with nothing to press.
 * This fires the quote runners already on the PulseX, Piteas, and 9mm cards.
 * PulseChain only. A quote is a read.
 */
import { useState } from "react";
import type { Node } from "@xyflow/react";
import { useDesk } from "./DeskContext";
import {
  formatStampStripFace,
  stampAllDeskQuotes,
  stampQuotesAvailable,
} from "./deskQuoteBus";

export function DeskStampButton({ nodes }: { nodes: Node[] }) {
  const { chainId } = useDesk();
  const [busy, setBusy] = useState(false);
  const [face, setFace] = useState<string | null>(null);
  if (!stampQuotesAvailable(chainId, nodes.map((n) => n.id))) return null;

  const onStamp = () => {
    if (busy || !stampQuotesAvailable(chainId, nodes.map((n) => n.id))) return;
    setBusy(true);
    setFace(null);
    void stampAllDeskQuotes(
      chainId,
      nodes.map((n) => n.id),
    )
      .then((results) => setFace(formatStampStripFace(results)))
      .finally(() => setBusy(false));
  };

  return (
    <>
      <button
        type="button"
        className="desk-strip-opt-btn desk-strip-apply-btn"
        disabled={busy}
        onClick={onStamp}
        title="Read PulseX, Piteas, and 9mm quotes. Nothing is signed."
      >
        {busy ? "Stamping…" : "Stamp DEX quotes"}
      </button>
      {face ? (
        <span className="fee-strip-opt" aria-live="polite">
          {face}
        </span>
      ) : null}
    </>
  );
}
