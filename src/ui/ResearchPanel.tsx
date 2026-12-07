/**
 * One research panel on the C1 thin client — health + table when worker is up on loopback.
 */
import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_WORKER_BASE,
  fetchWorkerHealth,
  fetchWorkerTable,
  fetchWorkerTableIds,
  workerBaseAllowed,
} from "../lib/workerClient";
import type { WorkerTable } from "../lib/workerContract";
import { RESEARCH_MODULE } from "../modules/research";
import { publishLocalServiceReality } from "../modules/reality";

type LoadState =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "down"; detail: string }
  | { kind: "live"; version: string; tables: string[] };

type TableState =
  | { kind: "empty" }
  | { kind: "loading"; id: string }
  | { kind: "error"; id: string; detail: string }
  | { kind: "ready"; table: WorkerTable & { provenance: { readKind: "offchain-research" } } };

export function ResearchPanel() {
  const [load, setLoad] = useState<LoadState>({ kind: "idle" });
  const [selected, setSelected] = useState("");
  const [table, setTable] = useState<TableState>({ kind: "empty" });

  const refresh = useCallback(async () => {
    setLoad({ kind: "checking" });
    setTable({ kind: "empty" });
    if (!workerBaseAllowed(DEFAULT_WORKER_BASE)) {
      setLoad({
        kind: "down",
        detail: "Worker base rejected — research client is loopback only.",
      });
      return;
    }
    const health = await fetchWorkerHealth(DEFAULT_WORKER_BASE);
    if (!health) {
      publishLocalServiceReality(RESEARCH_MODULE.id, false);
      setLoad({
        kind: "down",
        detail: "Research worker offline on 127.0.0.1:8766. Desk keeps working.",
      });
      return;
    }
    const tables = await fetchWorkerTableIds(DEFAULT_WORKER_BASE);
    if (!tables || tables.length === 0) {
      publishLocalServiceReality(RESEARCH_MODULE.id, false);
      setLoad({
        kind: "down",
        detail: `Worker v${health.version} up, but no tables listed.`,
      });
      return;
    }
    publishLocalServiceReality(RESEARCH_MODULE.id, true);
    setLoad({ kind: "live", version: health.version, tables });
    setSelected(tables[0]!);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (load.kind !== "live" || !selected) return;
    let cancelled = false;
    setTable({ kind: "loading", id: selected });
    void (async () => {
      const next = await fetchWorkerTable(DEFAULT_WORKER_BASE, selected);
      if (cancelled) return;
      if (!next) {
        setTable({
          kind: "error",
          id: selected,
          detail: "Table read failed or provenance missing.",
        });
        return;
      }
      setTable({ kind: "ready", table: next });
    })();
    return () => {
      cancelled = true;
    };
  }, [load, selected]);

  const badge =
    load.kind === "live" ? "live" : load.kind === "checking" ? "…" : "local";

  return (
    <div className="research-panel nodrag nowheel">
      <div className="research-panel-status" role="status">
        <span className={`research-badge research-badge-${badge === "live" ? "live" : "local"}`}>
          {badge}
        </span>
        <button type="button" disabled={load.kind === "checking"} onClick={() => void refresh()}>
          {load.kind === "checking" ? "Checking…" : "Refresh worker"}
        </button>
      </div>
      {load.kind === "idle" || load.kind === "checking" ? (
        <p className="hint">Probing loopback research worker…</p>
      ) : null}
      {load.kind === "down" ? <p className="hint">{load.detail}</p> : null}
      {load.kind === "live" ? (
        <>
          <p className="hint">
            Online · v{load.version} · {DEFAULT_WORKER_BASE}
          </p>
          <label className="research-table-pick">
            Table{" "}
            <select
              aria-label="Research table"
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
            >
              {load.tables.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </label>
        </>
      ) : null}
      {table.kind === "loading" ? (
        <p className="hint">Loading {table.id}…</p>
      ) : null}
      {table.kind === "error" ? (
        <p className="hint">{table.detail}</p>
      ) : null}
      {table.kind === "ready" ? (
        <div className="research-table-wrap">
          <div className="meta">{table.table.title}</div>
          <table className="research-table">
            <thead>
              <tr>
                {table.table.columns.map((col) => (
                  <th key={col.key}>{col.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.table.rows.length === 0 ? (
                <tr>
                  <td colSpan={Math.max(table.table.columns.length, 1)}>No rows</td>
                </tr>
              ) : (
                table.table.rows.map((row, index) => (
                  <tr key={`${table.table.id}-${index}`}>
                    {table.table.columns.map((col) => (
                      <td key={col.key}>{formatCell(row[col.key])}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <p className="hint">
            offchain-research
            {table.table.provenance.sources?.length
              ? ` · ${table.table.provenance.sources.join(", ")}`
              : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function formatCell(value: string | number | null | undefined): string {
  if (value == null) return "—";
  return String(value);
}
