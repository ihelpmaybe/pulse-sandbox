/**
 * HEX stakes on the Portfolio card — same on-chain read + HexStakePanel as HEX front.
 */
import { useHexDeskData } from "./useHexDeskData";
import { HexStakePanel } from "./HexStakePanel";

type Props = {
  rpcUrl: string;
  address: string | null;
};

export function PortfolioHexStakes({ rpcUrl, address }: Props) {
  const { stakes, globals, balLabel, busy, err, refresh } = useHexDeskData(
    rpcUrl,
    address,
  );

  const rows = stakes?.ok === true ? stakes.rows : [];
  const count = stakes?.ok === true ? stakes.stakeCount : 0;
  const currentDay = globals?.ok === true ? globals.currentDay : null;

  return (
    <div className="portfolio-hex-stakes nodrag">
      <div className="portfolio-hex-stakes-bar">
        <strong>HEX stakes</strong>
        <span className="portfolio-bag-meta">
          {address
            ? busy
              ? "reading…"
              : stakes?.ok && stakes.truncated
                ? `${count}+ open · face ${stakes.shown}`
                : `${count} open`
            : "need desk address"}
        </span>
      </div>
      {err ? <div className="hint warn">{err}</div> : null}
      {!address ? (
        <div className="hint">Paste 0x… in Lab bar to list stakes</div>
      ) : (
        <HexStakePanel
          stakes={rows}
          currentDay={currentDay}
          balLabel={balLabel}
          onRefresh={() => void refresh()}
          stakeCount={stakes?.ok ? stakes.stakeCount : null}
          truncated={stakes?.ok ? stakes.truncated : false}
        />
      )}
    </div>
  );
}
