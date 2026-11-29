import { useCallback, useEffect, useMemo, useState } from "react";
import type { Node } from "@xyflow/react";
import { useDesk } from "./DeskContext";
import {
  formatStampStripFace,
  listRegisteredDeskQuotes,
  stampAllDeskQuotes,
  subscribeDeskQuoteBus,
  type DeskStampVenueResult,
} from "./deskQuoteBus";
import { FeeStripHint } from "./FeeStripHint";
import { GasStrip } from "./GasStrip";
import {
  suggestDeskOpt,
  suggestionAfterApply,
  type DeskOptSuggestion,
} from "./deskFeeTally";
import { deskChainProfile } from "../modules/desk-chains";

function short(a: string) {
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

function sourceLabel(
  source: "trezor" | "lab" | "injected" | null,
): string | null {
  if (source === "trezor") return "Trezor";
  if (source === "lab") return "Practice";
  if (source === "injected") return "Browser";
  return null;
}

type Props = {
  /** Desk nodes — fee tally + opt scan (strip sits outside ReactFlow). */
  nodes: Node[];
  /** WAVE-300 #84 — brief “saved” after manual Save desk (App clears after 1s). */
  saveFlash?: boolean;
  /** Drop suggested modules onto the map (App owns addModule). */
  onAddModules?: (moduleIds: string[]) => void;
  /** Remove modules (e.g. drop Coinbase after Coast wins). */
  onRemoveModules?: (moduleIds: string[]) => void;
  /** Fit + select nodes (e.g. DEX set to stamp quotes). */
  onFocusModules?: (moduleIds: string[]) => void;
};

function suggestionHasAction(s: DeskOptSuggestion | null): boolean {
  if (!s) return false;
  return Boolean(
    s.addModuleIds?.length ||
      s.removeModuleIds?.length ||
      s.focusModuleIds?.length ||
      s.stampQuotes,
  );
}

type StampFace = {
  phase: "quoting" | "done";
  text: string;
  title?: string;
};

export function DeskStrip({
  nodes,
  saveFlash,
  onAddModules,
  onRemoveModules,
  onFocusModules,
}: Props) {
  const { chainId, rpcUrl, coin, address, derivationPath, addressSource } =
    useDesk();
  const [suggestion, setSuggestion] = useState<DeskOptSuggestion | null>(null);
  const [, setQuoteBusRev] = useState(0);
  const [stampFace, setStampFace] = useState<StampFace | null>(null);

  useEffect(
    () => subscribeDeskQuoteBus(() => setQuoteBusRev((n) => n + 1)),
    [],
  );

  const registeredQuotes = listRegisteredDeskQuotes();
  const registeredSet = new Set<string>(registeredQuotes);
  const dexOnMap = ["trade-pulsex", "trade-piteas", "trade-9mm"].filter((id) =>
    nodes.some((n) => n.id === id),
  );
  const canStampAll = dexOnMap.some((id) => registeredSet.has(id));

  let host = rpcUrl;
  try {
    host = new URL(rpcUrl).host;
  } catch {
    /* keep */
  }

  const chainFace = useMemo(() => {
    const p = deskChainProfile(chainId);
    return p.label || `chain ${chainId}`;
  }, [chainId]);

  const src = sourceLabel(addressSource);

  const runStamp = useCallback(async (targets: string[]) => {
    if (targets.length === 0) return;
    setStampFace({ phase: "quoting", text: "Quoting…" });
    const results: DeskStampVenueResult[] = await stampAllDeskQuotes(targets);
    const text = formatStampStripFace(results);
    const title = results
      .map((r) =>
        r.detail
          ? `${r.moduleId}: ${r.status} — ${r.detail}`
          : `${r.moduleId}: ${r.status}`,
      )
      .join("\n");
    setStampFace({ phase: "done", text, title });
  }, []);

  const onSuggest = useCallback(() => {
    setSuggestion(suggestDeskOpt(nodes));
  }, [nodes]);

  const onStampAll = useCallback(() => {
    const reg = new Set<string>(listRegisteredDeskQuotes());
    const targets = dexOnMap.filter((id) => reg.has(id));
    if (targets.length === 0) return;
    if (onFocusModules) onFocusModules(targets);
    void runStamp(targets);
  }, [dexOnMap, onFocusModules, runStamp]);

  const onApply = useCallback(() => {
    if (!suggestion) return;
    const added = suggestion.addModuleIds?.filter(Boolean) ?? [];
    const removed = suggestion.removeModuleIds?.filter(Boolean) ?? [];
    const focus = suggestion.focusModuleIds?.filter(Boolean) ?? [];
    const doStamp = Boolean(suggestion.stampQuotes);

    if (removed.length && onRemoveModules) onRemoveModules(removed);
    if (added.length && onAddModules) onAddModules(added);
    if (focus.length && onFocusModules) {
      onFocusModules(focus);
    }
    if (doStamp) {
      void runStamp(focus.length ? focus : dexOnMap);
    }

    const next =
      added.length > 0
        ? suggestionAfterApply(added, nodes)
        : removed.length > 0
          ? suggestDeskOpt(
              nodes.filter((n) => !removed.includes(n.id)),
            )
          : doStamp
            ? null
            : null;
    setSuggestion(next);
  }, [
    suggestion,
    onAddModules,
    onRemoveModules,
    onFocusModules,
    nodes,
    dexOnMap,
    runStamp,
  ]);

  const canApply =
    suggestionHasAction(suggestion) &&
    Boolean(
      (suggestion?.addModuleIds?.length && onAddModules) ||
        (suggestion?.removeModuleIds?.length && onRemoveModules) ||
        (suggestion?.focusModuleIds?.length && onFocusModules) ||
        suggestion?.stampQuotes,
    );

  return (
    <div className="desk-strip">
      <span title={`chainId ${chainId}`}>
        {chainFace}
        <span className="sep"> · </span>
        {chainId}
      </span>
      <span className="sep">·</span>
      <span title={rpcUrl}>network {host}</span>
      <span className="sep">·</span>
      <span className="coin">
        <img src={coin.logo} alt="" width={14} height={14} />
        {coin.symbol}
      </span>
      <span className="sep">·</span>
      {src ? (
        <span
          className={
            addressSource === "lab"
              ? "addr-source lab-chip"
              : addressSource === "injected"
                ? "addr-source inject-chip"
                : "addr-source trezor-chip"
          }
          title={
            addressSource === "trezor"
              ? (derivationPath ?? "device via Connect")
              : addressSource === "injected"
                ? "EIP-1193 browser wallet"
                : "software test · not hardware"
          }
        >
          {src}
        </span>
      ) : null}
      <span title={derivationPath ?? undefined}>
        {address ? short(address) : "connect wallet or Get address"}
      </span>
      <span className="sep">·</span>
      <GasStrip />
      <span className="sep">·</span>
      <FeeStripHint nodes={nodes} suggestion={suggestion} />
      <button
        type="button"
        className="desk-strip-opt-btn"
        onClick={onSuggest}
        title="Find a cheaper buy path onto Pulse (fees before you move)"
      >
        Find path
      </button>
      {canApply ? (
        <button
          type="button"
          className="desk-strip-opt-btn desk-strip-apply-btn"
          onClick={onApply}
          title={suggestion?.title}
        >
          {suggestion?.applyLabel ?? "Apply"}
        </button>
      ) : null}
      {canStampAll ? (
        <button
          type="button"
          className="desk-strip-opt-btn"
          onClick={onStampAll}
          title="Quote PulseX + Piteas + 9mm in parallel (existing module paths)"
          disabled={stampFace?.phase === "quoting"}
        >
          Stamp all
        </button>
      ) : null}
      {stampFace ? (
        <span
          className={
            stampFace.phase === "quoting"
              ? "desk-stamp-face quoting"
              : "desk-stamp-face"
          }
          title={stampFace.title}
          aria-live="polite"
        >
          {stampFace.text}
        </span>
      ) : null}
      {saveFlash ? (
        <span className="desk-save-flash" aria-live="polite">
          saved
        </span>
      ) : null}
    </div>
  );
}
