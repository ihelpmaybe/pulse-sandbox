import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  clearReachOverlays,
  publishDeskReachOverlay,
  reachClaimEvidence,
  reachGradeDiff,
  reachOverlayActiveCount,
  subscribeReality,
} from "../modules/reality";
import { allowNow, msUntilAllowed, POLITE, politeStats } from "../lib/polite";
import { AbiFacePanel } from "./AbiFacePanel";
import { DESK_REACH_TARGETS } from "../lib/deskReachTargets";

const rpcTargetIds = new Set(
  DESK_REACH_TARGETS.filter((target) => target.kind === "rpc").map((target) => target.id),
);

export type ReachRow = {
  id: string;
  label: string;
  claim: string;
  ok: boolean;
  status: number | null;
  ms: number;
  note?: string;
};

type Props = {
  /** bump to force refresh from parent */
  tick?: number;
};

const REACH_FETCH_TIMEOUT_MS = 30_000;

export function DeskReachPanel({ tick = 0 }: Props) {
  const [rows, setRows] = useState<ReachRow[]>([]);
  const [probing, setProbing] = useState(false);
  const [status, setStatus] = useState("idle");
  const [snapWhen, setSnapWhen] = useState<string | null>(null);
  const [realityRev, setRealityRev] = useState(0);
  const booted = useRef(false);
  const mountedRef = useRef(true);
  const reqSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  useEffect(() => subscribeReality(() => setRealityRev((n) => n + 1)), []);

  const run = useCallback(async (force: boolean) => {
    if (!allowNow("desk-reach-client", POLITE.reachMinClientMs)) {
      const wait = Math.ceil(
        msUntilAllowed("desk-reach-client", POLITE.reachMinClientMs) / 1000,
      );
      // Cool-down = host-budget wait — not a hard fail / origin down.
      setStatus(
        force
          ? `host-budget wait ${wait}s — not a hard fail`
          : `host-budget cool-down ${wait}s`,
      );
      return;
    }
    const seq = ++reqSeqRef.current;
    abortRef.current?.abort();
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    timerRef.current = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REACH_FETCH_TIMEOUT_MS);

    setStatus("probing…");
    setProbing(true);
    try {
      const q = force ? "?force=1" : "";
      const r = await fetch(`/desk-reach${q}`, {
        method: "GET",
        signal: controller.signal,
      });
      if (!mountedRef.current || reqSeqRef.current !== seq) return;
      if (!r.ok) {
        setStatus(`Desk Reach service returned HTTP ${r.status}. Upstream RPC and API status is unknown.`);
        setRows([]);
        setSnapWhen(null);
        return;
      }
      const j = (await r.json()) as {
        rows?: ReachRow[];
        when?: string;
        cached?: boolean;
        error?: string;
      } | null;
      if (!mountedRef.current || reqSeqRef.current !== seq) return;
      const parsedRows = Array.isArray(j?.rows) ? j.rows : [];
      if (j?.error && parsedRows.length === 0) {
        setRows([]);
        setSnapWhen(null);
        setStatus(
          j.error.includes("missing")
            ? `portable pack · ${j.error}`
            : `reach error · ${j.error}`,
        );
        return;
      }
      setRows(parsedRows);
      setSnapWhen(typeof j?.when === "string" ? j.when : null);
      publishDeskReachOverlay(parsedRows);
      const gradeDelta = parsedRows.filter((row) => reachGradeDiff(row.id) != null)
        .length;
      const up = parsedRows.filter((x) => x.ok).length;
      const n = parsedRows.length;
      const reachCache =
        r.headers.get("x-desk-reach-cache") === "hit" || j?.cached
          ? " · reach-cache"
          : "";
      const s = politeStats();
      const p = import.meta.env.DEV
        ? ` · ${s.hint}${s.hostWait > 0 ? ` · hostWaits ${s.hostWait}` : ""}`
        : "";
      const delta =
        gradeDelta > 0 ? ` · ${gradeDelta} overlay≠static` : "";
      const when = j?.when ? ` · ${j.when}` : "";
      setStatus(
        `${up}/${n} up${when}${reachCache}${delta}${p}${j?.error ? ` · note ${j.error}` : ""}`,
      );
    } catch (e) {
      if (!mountedRef.current || reqSeqRef.current !== seq) return;
      const msg = timedOut
        ? `request timed out after ${REACH_FETCH_TIMEOUT_MS / 1000}s`
        : e instanceof Error
          ? e.message
          : "request failed";
      setStatus(
        `Desk Reach probe failed · ${msg}. Upstream status is unknown.`,
      );
      setRows([]);
      setSnapWhen(null);
    } finally {
      if (reqSeqRef.current === seq) {
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        if (mountedRef.current) {
          setProbing(false);
        }
      }
    }
  }, []);

  useEffect(() => {
    if (booted.current && tick === 0) return;
    booted.current = true;
    void run(false);
  }, [run, tick]);

  const live = rows.filter((r) => r.ok && r.claim === "live");
  const door = rows.filter((r) => r.ok && r.claim === "door");
  const localUp = rows.filter((r) => r.ok && r.claim === "local");
  const limitedRpc = rows.filter((r) => !r.ok && r.status === 429 && rpcTargetIds.has(r.id));
  const downCount = rows.filter((r) => !r.ok).length - limitedRpc.length;

  const overlayDiffCount = useMemo(() => {
    void realityRev;
    return rows.filter((r) => reachGradeDiff(r.id) != null).length;
  }, [rows, realityRev]);

  const overlayStuck = useMemo(() => {
    void realityRev;
    return reachOverlayActiveCount();
  }, [realityRev]);

  const onClearOverlays = useCallback(() => {
    const n = clearReachOverlays();
    if (n > 0) setRealityRev((v) => v + 1);
  }, []);

  return (
    <div className="desk-reach nodrag nowheel">
      <div className="dr-bar">
        <span className="dr-status">{status}</span>
        {overlayDiffCount > 0 ? (
          <span
            className="dr-pill claim-diff"
            title="Shelf grade differs from MODULE_REALITY static claim"
          >
            {overlayDiffCount} Δ
          </span>
        ) : null}
        <button
          type="button"
          title="?force=1 — bypass server cache; still respects client polite cool-down (~20s). See lab/DESK-REACH.md"
          onClick={() => void run(true)}
          disabled={probing}
        >
          Reprobe
        </button>
        {overlayStuck > 0 ? (
          <button
            type="button"
            className="dr-clear-overlay"
            title="Reset HTTP reach overlays on shelf badges"
            onClick={onClearOverlays}
          >
            clear overlays
          </button>
        ) : null}
      </div>
      {rows.length > 0 && <div className="dr-summary">
        <span className="dr-pill live">{live.length} live-claim endpoints up</span>
        <span className="dr-pill door">{door.length} door-up</span>
        <span className="dr-pill local">{localUp.length} local-up</span>
        <span className="dr-pill down">{downCount} down</span>
        {limitedRpc.map((r) => (
          <span key={r.id} className="dr-pill down">
            {r.label} rate limited reads (HTTP 429)
          </span>
        ))}
      </div>}
      <div className="dr-grid">
        {rows.map((r) => {
          const diff = reachGradeDiff(r.id);
          const claimFace = diff
            ? `${diff.staticGrade}→${diff.effective}`
            : r.claim;
          const tip = diff
            ? `static ${diff.staticGrade} · overlay ${diff.effective}${r.note ? ` · ${r.note}` : ""}`
            : r.note || r.label;
          return (
            <div
              key={r.id}
              className={`dr-row ${r.ok ? "up" : "down"} claim-${r.claim}${diff ? " claim-diff" : ""}`}
              title={tip}
            >
              <span className="dr-label">{r.label}</span>
              <span className="dr-meta">
                {r.ok ? (r.status ?? "ok") : (
                  r.status === 429 ? "HTTP 429 · rate limited" :
                  r.status ? `HTTP ${r.status}` : "No HTTP response"
                )} · {r.ms}ms
                {!r.ok && r.note ? ` · ${r.note}` : ""}
              </span>
              <span className="dr-claim">{claimFace} · {reachClaimEvidence(r)}</span>
            </div>
          );
        })}
      </div>
      <AbiFacePanel />
      <div className="hint">
        polite · ~{POLITE.reachTtlMs / 1000}s cache · concurrency{" "}
        {POLITE.reachConcurrency} · door-up ≠ live path ·{" "}
        <strong>Save desk</strong> after Reprobe to keep map + quote stamps
      </div>
      <div className="hint truncate" title={snapWhen ?? undefined}>
        last snap · {snapWhen ?? "—"} · Vite also writes lab/desk-reach-raw.json
      </div>
    </div>
  );
}
