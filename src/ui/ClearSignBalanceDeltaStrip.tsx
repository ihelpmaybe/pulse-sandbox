import { useEffect, useState } from "react";
import { useDesk } from "../desk/DeskContext";
import {
  fetchClearSignBalanceDeltas,
  formatBalanceDeltaRow,
  isTemperSimulationAvailable,
  type ClearSignBalanceDeltaRow,
} from "../chain/clearSignBalanceDelta";
import type { ClearSignTxLine } from "./ClearSignTxSummary";

type Props = {
  lines: ClearSignTxLine[];
};

export function ClearSignBalanceDeltaStrip({ lines }: Props) {
  const { address, rpcUrl } = useDesk();
  const [hint, setHint] = useState("");
  const [rows, setRows] = useState<
    { label: string; formatted: ReturnType<typeof formatBalanceDeltaRow> }[] | null
  >(null);

  useEffect(() => {
    if (!address || !rpcUrl || !lines.length || isTemperSimulationAvailable()) {
      setRows(null);
      setHint("");
      return;
    }
    let cancelled = false;
    setHint("Reading balances (latest vs pending)…");
    void fetchClearSignBalanceDeltas(rpcUrl, address, lines).then((r) => {
      if (cancelled) return;
      if (!r.ok) {
        setRows(null);
        setHint(r.error);
        return;
      }
      setRows(
        r.rows.map((row: ClearSignBalanceDeltaRow) => ({
          label: row.label,
          formatted: formatBalanceDeltaRow(row),
        })),
      );
      setHint(
        "Temper off · Multicall3 latest vs pending tag (estimate, not a full trace).",
      );
    });
    return () => {
      cancelled = true;
    };
  }, [address, rpcUrl, lines]);

  if (!hint && !rows) return null;

  return (
    <div className="clear-sign-balance-delta nodrag">
      <div className="clear-sign-label">Balance delta</div>
      {rows?.map((row, i) => (
        <div className="hint" key={`${row.label}-${i}`}>
          {row.label} · before {row.formatted.before} · after{" "}
          {row.formatted.after} · Δ {row.formatted.delta}
        </div>
      ))}
      <div className="hint law">{hint}</div>
    </div>
  );
}