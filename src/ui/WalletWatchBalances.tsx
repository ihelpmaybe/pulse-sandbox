import { fmtUsd } from "../lib/dexscreener";
import type { TokenUsdQuote } from "../lib/tokenPrices";

export type WalletWatchBalRow = {
  id: string;
  symbol: string;
  logo: string;
  text: string;
  zero: boolean;
  quote?: TokenUsdQuote;
  valueUsd: number | null;
  /** ERC-20 contract for scan token link; null/empty = native. */
  tokenAddress?: string | null;
  /** Optional Blockscout token page URL (non-zero ERC-20 rows). */
  tokenScanUrl?: string | null;
  /** Native PLS → wallet address on scan (not token page). */
  addressScanUrl?: string | null;
};

type Props = {
  rows: WalletWatchBalRow[];
  hideZero?: boolean;
};

export function WalletWatchBalances({ rows, hideZero = false }: Props) {
  const shown = hideZero ? rows.filter((r) => !r.zero) : rows;
  const hidden = hideZero ? rows.length - shown.length : 0;
  if (shown.length === 0) {
    return (
      <div className="ww-bals ww-bals-empty">
        {hideZero ? "no non-zero balances" : "—"}
      </div>
    );
  }
  return (
    <div className="ww-bals">
      {shown.map((r) => (
        <div key={r.id} className={`ww-bal${r.zero ? " zero" : ""}`}>
          <img src={r.logo} alt="" width={14} height={14} />
          {r.addressScanUrl && !r.zero ? (
            <a
              className="sym"
              href={r.addressScanUrl}
              target="_blank"
              rel="noreferrer"
              title="Open wallet on scan"
            >
              {r.symbol}
            </a>
          ) : r.tokenScanUrl && !r.zero ? (
            <a
              className="sym"
              href={r.tokenScanUrl}
              target="_blank"
              rel="noreferrer"
              title="Open token on scan"
            >
              {r.symbol}
            </a>
          ) : (
            <span className="sym">{r.symbol}</span>
          )}
          <span className="amt">{r.text}</span>
          <span
            className="usd"
            title={
              r.quote?.dex?.pairUrl ??
              (r.quote?.source ? `via ${r.quote.source}` : undefined)
            }
          >
            {r.quote?.priced && r.quote.priceUsd != null
              ? fmtUsd(r.quote.priceUsd)
              : r.zero
                ? ""
                : "—"}
            {r.valueUsd != null ? ` · ${fmtUsd(r.valueUsd)}` : ""}
            {r.quote?.priceQuality === "spread" && r.quote.spreadPct != null
              ? ` · ~${r.quote.spreadPct.toFixed(0)}%`
              : ""}
          </span>
          {r.quote?.priceQuality === "spread" ? (
            <span
              className="ww-price-warn"
              title="9mm vs Dex spread exceeds warn threshold"
            >
              Δ
            </span>
          ) : null}
        </div>
      ))}
      {hidden > 0 ? (
        <div className="hint">hidden {hidden} zero</div>
      ) : null}
    </div>
  );
}
