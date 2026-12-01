import { useEffect, useState } from "react";
import {
  asyncTxRiskHints,
  syncTxRiskHints,
  type TxRiskHint,
} from "../lib/txRiskHints";

type Props = {
  tokenAddress?: string | null;
  recipient?: string | null;
  amountHuman?: string | null;
  fromAddress?: string | null;
  trustedAddresses?: readonly string[] | null;
};

/** Compact pre-Confirm risk strip — catalog + Dex liq + poison lookalike. */
export function TxRiskStrip({
  tokenAddress,
  recipient,
  amountHuman,
  fromAddress,
  trustedAddresses,
}: Props) {
  const [hints, setHints] = useState<TxRiskHint[]>(() =>
    syncTxRiskHints({
      tokenAddress,
      recipient,
      amountHuman,
      fromAddress,
      trustedAddresses,
    }),
  );

  useEffect(() => {
    const sync = syncTxRiskHints({
      tokenAddress,
      recipient,
      amountHuman,
      fromAddress,
      trustedAddresses,
    });
    setHints(sync);
    let cancelled = false;
    void (async () => {
      const more = await asyncTxRiskHints({ tokenAddress });
      if (cancelled) return;
      setHints([...sync, ...more]);
    })();
    return () => {
      cancelled = true;
    };
  }, [tokenAddress, recipient, amountHuman, fromAddress, trustedAddresses]);

  if (!hints.length) return null;

  return (
    <div className="tx-risk-strip nodrag" role="status">
      {hints.map((h, i) => (
        <div
          key={`${h.tone}-${i}`}
          className={`hint${h.tone === "warn" ? " warn" : h.tone === "ok" ? " addr-live" : ""}`}
        >
          {h.text}
        </div>
      ))}
      <div className="hint law">
        Yellow = look twice · not a safety guarantee
      </div>
    </div>
  );
}
