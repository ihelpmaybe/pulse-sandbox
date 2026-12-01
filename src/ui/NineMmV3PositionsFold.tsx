/** 9mm V3 — compact NPM position list (tokenId → liquidity). */
import { useCallback, useState } from "react";
import type { Address } from "viem";
import {
  fetchNineMmV3Positions,
  formatNineMmPositionLine,
  type NineMmV3PositionRow,
} from "../chain/nineMmV3Positions";
import { NINE_MM_V3_NPM } from "../chain/nineMmLp";
import { useDesk } from "../desk/DeskContext";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";

export function NineMmV3PositionsFold() {
  const { rpcUrl, address } = useDesk();
  const [rows, setRows] = useState<NineMmV3PositionRow[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
      setStatus("Set signer address");
      setRows([]);
      return;
    }
    setBusy(true);
    setStatus("Reading NPM…");
    const rpc = rpcUrl.trim() || DEFAULT_RPC_URL;
    const r = await fetchNineMmV3Positions(rpc, address as Address);
    setBusy(false);
    if (!r.ok) {
      setStatus(r.error);
      setRows([]);
      return;
    }
    setRows(r.rows);
    setStatus(
      r.rows.length === 0
        ? "No V3 LP NFTs"
        : `${r.rows.length} position${r.rows.length === 1 ? "" : "s"}${r.truncated ? " · capped 48" : ""}`,
    );
  }, [address, rpcUrl]);

  return (
    <details className="nine-mm-v3-pos nodrag">
      <summary>V3 positions · NPM read</summary>
      <div className="hint law">
        NPM {NINE_MM_V3_NPM.slice(0, 8)}… · liq sort desc · paste id into LP fold
      </div>
      <button type="button" disabled={busy} onClick={() => void refresh()}>
        {busy ? "Loading…" : "Load positions"}
      </button>
      {status ? <div className="hint addr-live">{status}</div> : null}
      {rows.length > 0 ? (
        <div className="nine-mm-v3-pos-grid">
          {rows.map((row) => (
            <button
              key={row.tokenId.toString()}
              type="button"
              className="nine-mm-v3-pos-card"
              title={`ticks ${row.tickLower}…${row.tickUpper} · liquidity raw ${row.liquidity.toString()}`}
              onClick={() => {
                void navigator.clipboard?.writeText(row.tokenId.toString());
                setStatus(`Copied #${row.tokenId.toString()}`);
              }}
            >
              {formatNineMmPositionLine(row)}
            </button>
          ))}
        </div>
      ) : null}
    </details>
  );
}