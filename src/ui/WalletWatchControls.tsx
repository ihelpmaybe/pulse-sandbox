import { PORTFOLIO_VENUES } from "../modules/portfolio";
import type { WalletWatchPriceSource } from "../modules/wallet-watch";
import { PULSECHAIN } from "../modules/pulsechain";
import { explorerAddressUrl } from "../lib/blockscout";
import type { WalletWatchBalRow } from "./WalletWatchBalances";

type Props = {
  override: string;
  checksumWarn: string | null;
  venueId: string;
  watchAddr: string | null;
  sourceChip: string;
  priceMode: WalletWatchPriceSource;
  pricesOnRefreshOnly: boolean;
  hideZero: boolean;
  rows: WalletWatchBalRow[];
  venueLabel: string;
  venueAddressUrl: boolean;
  onOverrideChange: (value: string) => void;
  onOverrideClear?: () => void;
  onVenueChange: (venueId: string) => void;
  onOpenAttached: () => void;
  onPriceModeChange: (mode: WalletWatchPriceSource) => void;
  onPricesOnRefreshOnlyChange: (value: boolean) => void;
  onHideZeroChange: (value: boolean) => void;
  refreshWaitSec: number;
  onRefresh: () => void;
  onExportCsv: () => void;
};

export function WalletWatchControls({
  override,
  checksumWarn,
  venueId,
  watchAddr,
  sourceChip,
  priceMode,
  pricesOnRefreshOnly,
  hideZero,
  rows,
  venueLabel,
  venueAddressUrl,
  onOverrideChange,
  onOverrideClear,
  onVenueChange,
  onOpenAttached,
  onPriceModeChange,
  onPricesOnRefreshOnlyChange,
  onHideZeroChange,
  refreshWaitSec,
  onRefresh,
  onExportCsv,
}: Props) {
  return (
    <>
      <label className="ww-override">
        <span>watch</span>
        <input
          type="text"
          spellCheck={false}
          placeholder="desk address · or 0x…"
          value={override}
          onChange={(e) => onOverrideChange(e.target.value)}
          aria-invalid={checksumWarn ? true : undefined}
        />
        {override.trim() && onOverrideClear ? (
          <button
            type="button"
            className="ww-override-clear nodrag"
            title="Clear override · use desk address"
            onClick={onOverrideClear}
          >
            clear
          </button>
        ) : null}
      </label>
      {checksumWarn ? (
        <div className="ww-checksum-warn" role="status">
          {checksumWarn}
        </div>
      ) : null}
      <label className="ww-attach">
        <span>portfolio</span>
        <select
          value={venueId}
          onChange={(e) => onVenueChange(e.target.value)}
          aria-label="Attach portfolio face"
        >
          {PORTFOLIO_VENUES.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
        <button type="button" className="ww-open" onClick={onOpenAttached}>
          Open
        </button>
      </label>
      <div className="ww-attach-hint">
        {venueAddressUrl && watchAddr
          ? `opens ${venueLabel} with address`
          : `opens ${venueLabel} · paste address there if needed`}
      </div>
      <div className="ww-meta">
        <span title={watchAddr ?? undefined}>
          {sourceChip === "override" ? (
            <span
              className="wallet-source-chip override-chip"
              title="watch override — not Connect / not Trezor"
            >
              Override
            </span>
          ) : sourceChip === "Lab" ? (
            <span
              className="wallet-source-chip lab-chip"
              title="software test · not hardware"
            >
              Lab
            </span>
          ) : sourceChip === "Trezor" ? (
            <span
              className="wallet-source-chip trezor-chip"
              title="desk address via Connect"
            >
              Connect
            </span>
          ) : null}{" "}
          {watchAddr ? shortAddr(watchAddr) : "no address"} · {sourceChip}
        </span>
        <label className="ww-price-src" title="USD price enrich path">
          <span>USD</span>
          <select
            value={priceMode}
            onChange={(e) =>
              onPriceModeChange(e.target.value as WalletWatchPriceSource)
            }
            aria-label="USD price source"
          >
            <option value="auto">auto (names who answered)</option>
            <option value="9mm">9mm</option>
            <option value="dex">Dex</option>
          </select>
        </label>
        <label
          className="ww-quiet"
          title="90s poll skips Dex/9mm; only manual Refresh fetches USD"
        >
          <input
            type="checkbox"
            checked={pricesOnRefreshOnly}
            onChange={(e) => onPricesOnRefreshOnlyChange(e.target.checked)}
          />
          <span>quiet USD</span>
        </label>
        <label className="ww-quiet" title="Hide coins with zero balance">
          <input
            type="checkbox"
            checked={hideZero}
            onChange={(e) => onHideZeroChange(e.target.checked)}
          />
          <span>hide 0</span>
        </label>
        <button
          type="button"
          disabled={refreshWaitSec > 0}
          title={
            refreshWaitSec > 0
              ? `polite gate · wait ${refreshWaitSec}s`
              : "Manual refresh"
          }
          onClick={onRefresh}
        >
          {refreshWaitSec > 0 ? `wait ${refreshWaitSec}s` : "Refresh"}
        </button>
        <button
          type="button"
          className="ww-export"
          disabled={rows.every((r) => r.zero)}
          onClick={onExportCsv}
          title="Download balances + USD columns"
        >
          CSV
        </button>
        {watchAddr ? (
          <a
            href={explorerAddressUrl(PULSECHAIN.explorer, watchAddr)}
            target="_blank"
            rel="noreferrer"
          >
            scan
          </a>
        ) : null}
      </div>
    </>
  );
}

function shortAddr(a: string): string {
  const s = a.trim();
  if (s.length < 12) return s;
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}