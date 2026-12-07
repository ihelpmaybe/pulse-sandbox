import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNodes, useReactFlow } from "@xyflow/react";
import { parseAmount, formatUnits } from "../chain/pulsex";
import { computeCorridor, resolvePlanningPriceUsd } from "../fees/compute";
import type { Corridor } from "../fees/types";
import { FeeMapInboundList } from "./FeeMapInboundList";
import { FeeMapCorridorChrome } from "./FeeMapCorridorChrome";
import { FeeMapHopList } from "./FeeMapHopList";
import { FeeMapPlanningFields } from "./FeeMapPlanningFields";
import {
  FeeMapRecalcFace,
  type FeeMapRecalcView,
} from "./FeeMapRecalcFace";
import { patchCorridor, sumSlippageBps } from "./feeMapCorridorUtils";
import { pullCorridorHopsFromDesk } from "../fees/fromDesk";
import { scanDeskQuoteFreshness } from "../fees/deskQuoteScan";
import { collectInboundQuoteCompare } from "../fees/inboundQuoteCompare";
import {
  firstLiveStampMismatch,
  liveStampAmountWarnings,
} from "../fees/liveStampCheck";
import {
  onrampHonestyPullHint,
  stampsAppliedHint,
  venueMismatchPullHint,
} from "../fees/livePull";
import {
  corridorExportPayload,
  corridorImportFailureMessage,
  deleteSavedCorridor,
  hasSavedCorridorName,
  loadSavedCorridors,
  parseCorridorImportPayload,
  renameSavedCorridor,
  saveNamedCorridor,
  type SavedCorridor,
} from "../fees/corridorStorage";
import {
  applyGasHintToCorridor,
  fetchPlsUsdHint,
  type PlsUsdHint,
} from "../fees/gasHintApply";
import { fetchGasLive } from "../lib/gasLive";
import { downloadJson } from "../desk/deskPersist";
import { useDesk } from "../desk/DeskContext";
import { newHopId, seedHop } from "../modules/fee-map";
import type { FeeMapNodeData } from "../FeeMapNode";

type Props = {
  nodeId: string;
  corridor: Corridor;
};

export function FeeMapPanel({ nodeId, corridor }: Props) {
  const { updateNodeData, getNodes } = useReactFlow();
  const deskNodes = useNodes();
  const { rpcUrl } = useDesk();
  const [result, setResult] = useState<FeeMapRecalcView | null>(null);
  const [pullNotes, setPullNotes] = useState<string[] | null>(null);
  const [stampHint, setStampHint] = useState<string | null>(null);
  const [lastPulledQuoteAt, setLastPulledQuoteAt] = useState(0);
  const [saveName, setSaveName] = useState("");
  const [saved, setSaved] = useState<SavedCorridor[]>(() => loadSavedCorridors());
  const [gasBusy, setGasBusy] = useState(false);
  const [gasPlsUsd, setGasPlsUsd] = useState<PlsUsdHint | null>(null);
  const [pullToast, setPullToast] = useState<string | null>(null);
  const pullToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [amountDraft, setAmountDraft] = useState(
    () => corridor.amountInHuman ?? "",
  );
  const amountDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const decimals = corridor.amountInDecimals ?? 18;
  const planningPrice = resolvePlanningPriceUsd(corridor);
  const includeSlippage = corridor.includeSlippageLegs !== false;
  const slippageTotalBps = useMemo(() => sumSlippageBps(corridor), [corridor]);

  const quoteFresh = useMemo(
    () => scanDeskQuoteFreshness(deskNodes),
    [deskNodes],
  );
  const quotesNewerThanPull =
    quoteFresh.maxQuoteAt > 0 && quoteFresh.maxQuoteAt > lastPulledQuoteAt;

  const syncCorridor = useCallback(
    (
      next:
        | Partial<Corridor>
        | Corridor
        | ((c: Corridor) => Corridor),
    ) => {
      const merged =
        typeof next === "function"
          ? next(corridor)
          : patchCorridor(corridor, next);
      updateNodeData(nodeId, { corridor: merged } satisfies Partial<FeeMapNodeData>);
      setResult(null);
    },
    [corridor, nodeId, updateNodeData],
  );

  const amountHuman = corridor.amountInHuman ?? "";

  useEffect(() => {
    setAmountDraft(amountHuman);
  }, [amountHuman]);

  useEffect(() => {
    return () => {
      if (amountDebounceRef.current) clearTimeout(amountDebounceRef.current);
    };
  }, []);

  const commitAmountHuman = useCallback(
    (next: string) => {
      if (next === (corridor.amountInHuman ?? "")) return;
      syncCorridor({ amountInHuman: next });
    },
    [corridor.amountInHuman, syncCorridor],
  );

  const onAmountInput = useCallback(
    (next: string) => {
      setAmountDraft(next);
      if (amountDebounceRef.current) clearTimeout(amountDebounceRef.current);
      amountDebounceRef.current = setTimeout(() => commitAmountHuman(next), 450);
    },
    [commitAmountHuman],
  );

  const flushAmountDraft = useCallback(() => {
    if (amountDebounceRef.current) {
      clearTimeout(amountDebounceRef.current);
      amountDebounceRef.current = null;
    }
    commitAmountHuman(amountDraft);
  }, [amountDraft, commitAmountHuman]);

  const hops = corridor.hops;
  const collapseHops = hops.length >= 4;

  const inboundCompare = useMemo(
    () => collectInboundQuoteCompare(deskNodes),
    [deskNodes],
  );

  const stampMismatch = useMemo(() => {
    const amountInBase = parseAmount(amountHuman, decimals);
    if (amountInBase === null) return null;
    return firstLiveStampMismatch(corridor, amountInBase);
  }, [amountHuman, corridor, decimals]);

  const pullFromDesk = useCallback(() => {
    const pulled = pullCorridorHopsFromDesk(getNodes());
    setPullNotes(pulled.notes.length ? pulled.notes : null);
    if (pullToastTimer.current) clearTimeout(pullToastTimer.current);
    if (!pulled.found) {
      setPullToast(null);
      setStampHint(null);
      return;
    }
    const stampLine = stampsAppliedHint(pulled.pullMeta);
    const mismatchLine = venueMismatchPullHint(pulled.pullMeta);
    const honestyLine = onrampHonestyPullHint(pulled.pullMeta);
    setStampHint(stampLine);
    const alertBits = [mismatchLine, honestyLine].filter(Boolean);
    const toastLine = alertBits.length
      ? `${stampLine ?? "Pulled"} · ${alertBits.join(" · ")}`
      : (stampLine ?? "Pulled · fee packs only");
    setPullToast(toastLine);
    pullToastTimer.current = setTimeout(() => {
      setPullToast((cur) => (cur === toastLine ? null : cur));
      pullToastTimer.current = null;
    }, alertBits.length ? 3200 : 1500);
    setResult(null);
    const fresh = scanDeskQuoteFreshness(getNodes());
    if (fresh.maxQuoteAt > 0) setLastPulledQuoteAt(fresh.maxQuoteAt);
    syncCorridor((c) => ({
      ...c,
      hops: pulled.hops,
    }));
  }, [getNodes, syncCorridor]);

  const pullGasPlanning = useCallback(async () => {
    setGasBusy(true);
    const snap = await fetchGasLive(rpcUrl);
    if (!snap.ok) {
      setGasBusy(false);
      return;
    }
    const plsUsd = await fetchPlsUsdHint();
    setGasPlsUsd(plsUsd);
    setGasBusy(false);
    syncCorridor((c) => applyGasHintToCorridor(c, snap, plsUsd));
  }, [rpcUrl, syncCorridor]);

  const runRecalc = useCallback(() => {
    const amountInBase = parseAmount(amountHuman, decimals);
    const priceUsd = resolvePlanningPriceUsd(corridor);
    if (amountInBase === null) {
      setResult({
        amountIn: amountHuman || "—",
        amountOut: "—",
        totalCost: "—",
        priceUsd,
        hopLines: [],
        warnings: ["invalid start amount"],
      });
      return;
    }
    const stampWarn = liveStampAmountWarnings(corridor, amountInBase);
    const out = computeCorridor(corridor, amountInBase);
    const allWarnings = [...stampWarn, ...out.warnings];
    setResult({
      amountIn: formatUnits(amountInBase, decimals, 8),
      amountOut: formatUnits(out.amountOutApprox, decimals, 8),
      totalCost: formatUnits(out.totalCostBaseApprox, decimals, 8),
      priceUsd,
      hopLines: out.hopsOut.map(
        (h) =>
          `${h.label}: → ${formatUnits(h.notionalAfterHop, decimals, 6)} (fee ${formatUnits(h.costBaseApprox, decimals, 6)})`,
      ),
      warnings: allWarnings.length ? allWarnings.slice(0, 10) : [],
    });
  }, [amountHuman, corridor, decimals]);

  const setAmountFromStamp = useCallback(() => {
    if (!stampMismatch) return;
    syncCorridor({
      amountInHuman: formatUnits(stampMismatch.stampIn, decimals, 8),
    });
  }, [decimals, stampMismatch, syncCorridor]);

  const renameCorridor = useCallback(() => {
    const from = saveName.trim();
    if (!from || !hasSavedCorridorName(from)) return;
    const to = window.prompt(`Rename saved corridor “${from}” to:`, from);
    if (to == null) return;
    const result = renameSavedCorridor(from, to);
    if (!result.ok) {
      if (result.reason) window.alert(result.reason);
      return;
    }
    setSaved(result.saved);
    if (to.trim()) setSaveName(to.trim());
  }, [saveName]);

  const saveCorridor = useCallback(() => {
    const name = saveName.trim();
    if (!name) return;
    if (hasSavedCorridorName(name)) {
      const ok = window.confirm(`Overwrite saved corridor “${name}”?`);
      if (!ok) return;
    }
    setSaved(saveNamedCorridor(name, corridor));
  }, [corridor, saveName]);

  const exportCorridor = useCallback(() => {
    const payload = corridorExportPayload(corridor, saveName);
    const slug = (saveName.trim() || corridor.label || "corridor")
      .replace(/[^\w.-]+/g, "-")
      .slice(0, 48);
    void downloadJson(payload, `fee-corridor-${slug}.json`, { sources: ["fee-corridor"] });
  }, [corridor, saveName]);

  const openCorridorImport = useCallback(() => {
    importInputRef.current?.click();
  }, []);

  const onCorridorImportFile = useCallback(
    async (file: File) => {
      let raw: unknown;
      try {
        raw = JSON.parse(await file.text());
      } catch {
        window.alert("Import failed — invalid JSON");
        return;
      }
      const imported = parseCorridorImportPayload(raw);
      if (!imported) {
        window.alert(corridorImportFailureMessage(raw));
        return;
      }
      const name =
        typeof raw === "object" &&
        raw !== null &&
        "name" in raw &&
        typeof (raw as { name?: string }).name === "string"
          ? (raw as { name: string }).name
          : imported.label;
      const ok = window.confirm(
        `Import corridor “${name}” (${imported.hops.length} hops)? This replaces the current hops and settings on this node.`,
      );
      if (!ok) return;
      syncCorridor(imported);
      if (name && !saveName.trim()) setSaveName(name);
    },
    [saveName, syncCorridor],
  );

  return (
    <div className="pulsex-trade nodrag fee-map-panel">
      <label className="amount-label">
        Start amount
        <input
          value={amountDraft}
          onChange={(e) => onAmountInput(e.target.value)}
          onBlur={flushAmountDraft}
          inputMode="decimal"
          placeholder="1000"
        />
      </label>
      <FeeMapInboundList
        rows={inboundCompare.rows}
        hint={inboundCompare.hint}
      />

      <FeeMapPlanningFields
        corridor={corridor}
        decimals={decimals}
        planningPrice={planningPrice}
        includeSlippage={includeSlippage}
        slippageTotalBps={slippageTotalBps}
        quotesNewerThanPull={quotesNewerThanPull}
        stampedNodeCount={quoteFresh.quotedNodeIds.length}
        gasPlsUsd={gasPlsUsd}
        onSync={syncCorridor}
      />

      <FeeMapHopList
        hops={hops}
        decimals={decimals}
        collapseHops={collapseHops}
        onCorridor={syncCorridor}
      />

      <div className="swap-actions">
        <button
          type="button"
          onClick={pullFromDesk}
          title="Live quote stamps when present, else fee packs"
          className={quotesNewerThanPull ? "primary" : undefined}
        >
          Pull from desk{quotesNewerThanPull ? " · new quotes" : ""}
        </button>
        <button
          type="button"
          onClick={() => void pullGasPlanning()}
          disabled={gasBusy}
          title="One eth_gasPrice read (polite TTL) — planning only"
        >
          {gasBusy ? "gas…" : "Gas hint"}
        </button>
        <button
          type="button"
          onClick={() =>
            syncCorridor((c) => ({
              ...c,
              hops: [...c.hops, seedHop(newHopId(), "Hop", "other")],
            }))
          }
        >
          + Hop
        </button>
        <button type="button" className="primary" onClick={runRecalc}>
          Recalc
        </button>
      </div>

      <FeeMapCorridorChrome
        saveName={saveName}
        onSaveNameChange={setSaveName}
        saved={saved}
        onSave={saveCorridor}
        onExport={exportCorridor}
        onImport={openCorridorImport}
        onLoad={(c) => syncCorridor(c)}
        onRenameSave={
          saveName.trim() && hasSavedCorridorName(saveName.trim())
            ? renameCorridor
            : undefined
        }
        onDeleteSave={() => {
          const name = saveName.trim();
          if (!name) return;
          if (!hasSavedCorridorName(name)) return;
          const ok = window.confirm(`Delete saved corridor “${name}”?`);
          if (!ok) return;
          setSaved(deleteSavedCorridor(name));
        }}
      />
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void onCorridorImportFile(file);
        }}
      />

      <FeeMapRecalcFace
        decimals={decimals}
        pullToast={pullToast}
        stampHint={stampHint}
        pullNotes={pullNotes}
        stampMismatch={stampMismatch}
        result={result}
        onSetAmountFromStamp={setAmountFromStamp}
      />
    </div>
  );
}
