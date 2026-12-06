/**
 * Topbar tip jar — resolves hosted donate.json (signed) → bunker fallback.
 */
import { useEffect, useState } from "react";
import { FOOTER_DONATION } from "../data/wallets";
import { resolveDonate, type DonateResolved } from "../data/resolveDonate";

function shortAddr(a: string): string {
  if (a.length < 12) return a;
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

export function DeskDonateChip() {
  const [tip, setTip] = useState<DonateResolved>({
    ...FOOTER_DONATION,
    source: "fallback",
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void resolveDonate(FOOTER_DONATION).then((r) => {
      if (!cancelled) setTip(r);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const onCopy = () => {
    void navigator.clipboard.writeText(tip.address).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div
      className="desk-donate-chip nodrag"
      title={`${tip.label} · ${tip.address} · ${tip.source === "remote" ? "live donate.json" : "bunker fallback"}`}
    >
      <span className="desk-donate-label">Optional tip</span>
      <code className="desk-donate-addr">{shortAddr(tip.address)}</code>
      <button type="button" className="ghost" onClick={onCopy}>
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
