import { useEffect, useState } from "react";
import type { HexGlobalFace } from "../chain/hexGlobal";
import { formatAgeLabel } from "./useQuoteGate";

type Props = {
  hexGlobal: HexGlobalFace | null;
  hexGlobalAt: number | null;
};

/** Thin HEX globals one-liner on the main face (no details open). */
export function WalletWatchTshareStrip({ hexGlobal, hexGlobalAt }: Props) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (hexGlobalAt == null) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [hexGlobalAt]);

  if (hexGlobal?.ok !== true) return null;
  const shareAge = hexGlobalAt != null ? formatAgeLabel(hexGlobalAt) : null;
  const locked = compactLockedHex(hexGlobal.lockedHexLabel);
  const line = `T-share ${hexGlobal.tShareRateHexLabel} HEX · day ${hexGlobal.currentDay}${
    locked ? ` · locked ≈${locked} HEX` : ""
  }${shareAge ? ` · ${shareAge}` : ""}`;

  return (
    <div
      className="ww-tshare-strip"
      title="HEX globals() via rpc-proxy · coalesced with Coins"
    >
      {line}
    </div>
  );
}

function compactLockedHex(raw: string): string | null {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n >= 1_000_000_000) {
    return `${(n / 1_000_000_000).toFixed(2)}B`;
  }
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(2)}M`;
  }
  if (n >= 10_000) {
    return n.toLocaleString(undefined, { maximumFractionDigits: 0 });
  }
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}