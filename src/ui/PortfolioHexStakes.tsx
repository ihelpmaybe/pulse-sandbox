/**
 * HEX stakes on the Portfolio card — same on-chain read + HexStakePanel as HEX front.
 */
import { useHexDeskData } from "./useHexDeskData";
import { HexStakePanel } from "./HexStakePanel";
import { useState } from "react";
import { isAddress } from "viem";
import { fetchHexStakeSummary } from "../chain/hexStakes";
import { fetchHexGlobalFace, HEX_TOKEN } from "../chain/hexGlobal";
import { downloadJson } from "../desk/deskPersist";
import { useDesk } from "../desk/DeskContext";

type Props = {
  rpcUrl: string;
  address: string | null;
};

export function PortfolioHexStakes({ rpcUrl, address }: Props) {
  const { chainId } = useDesk();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const { stakes, globals, balLabel, busy, err, refresh } = useHexDeskData(
    rpcUrl,
    address,
  );

  const rows = stakes?.ok === true ? stakes.rows : [];
  const count = stakes?.ok === true ? stakes.stakeCount : 0;
  const currentDay = globals?.ok === true ? globals.currentDay : null;

  async function exportResearchRows() {
    if (!address || !isAddress(address)) return;
    setExporting(true);
    setExportError("");
    try {
      const globalRead = await fetchHexGlobalFace(rpcUrl);
      if (!globalRead.ok) throw new Error(globalRead.error);
      const stakeRead = await fetchHexStakeSummary(rpcUrl, address);
      if (!stakeRead.ok) throw new Error(stakeRead.error);
      await downloadJson({
        chainId, address, contract: HEX_TOKEN, collectedAt: new Date().toISOString(),
        globals: globalRead,
        stakes: { ...stakeRead, rows: stakeRead.rows.map(row => ({
          ...row, hearts: row.hearts.toString(), stakeShares: row.stakeShares.toString(),
        })) },
      }, `hex-research-${chainId}-${address}.json`, { chainId, sources: ["hex-research", "pulse-rpc"] });
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "Export failed");
    } finally {
      setExporting(false);
    }
  }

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
      {address && isAddress(address) && <button type="button" disabled={exporting}
        onClick={() => void exportResearchRows()}>
        {exporting ? "Reading HEX data…" : "Export HEX research JSON"}
      </button>}
      {exportError && <div role="alert">{exportError}</div>}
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
