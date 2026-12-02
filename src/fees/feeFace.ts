/**
 * Compact fee string for card title-row — from pack legs or live quote %.
 */
import { formatPls } from "../lib/ethBalance";
import { formatGasPriceBeat } from "../lib/gasLive";
import type { FeeLeg } from "./types";

function formatPctFromBps(bps: number): string {
  const pct = bps / 100;
  if (Number.isInteger(pct)) return `${pct}%`;
  return `${pct.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}%`;
}

function formatUsd(n: number): string {
  if (Number.isInteger(n)) return `$${n}`;
  return `$${n.toFixed(2)}`;
}

function parseGasNoteLabel(note: string | undefined): string | null {
  if (!note) return null;
  const m = note.match(/gas\s*@\s*([^·]+)/i);
  return m?.[1]?.trim() || null;
}

function formatGasWeiHint(flatWei: string): string | null {
  try {
    const wei = BigInt(flatWei);
    if (wei <= 0n) return null;
    // Small bundle = typical simple-send / approve cost in native units.
    if (wei < 10n ** 15n) return `~${formatPls(wei, 3)} gas`;
    return `~${formatGasPriceBeat(wei)}`;
  } catch {
    return null;
  }
}

/** One-line face from FeeHop / pack legs (pct + flats + gas flag). */
export function feeFaceFromLegs(legs: readonly FeeLeg[] | undefined | null): string | null {
  if (!legs?.length) return null;
  let bps = 0;
  let sawPct = false;
  let flat = 0;
  let gasBare = false;
  let gasHint: string | null = null;
  let gasNoteLabel: string | null = null;
  for (const leg of legs) {
    if (leg.kind === "pct" || leg.kind === "slippage") {
      sawPct = true;
      if (typeof leg.bps === "number" && Number.isFinite(leg.bps)) {
        bps += Math.max(0, leg.bps);
      }
    } else if (leg.kind === "flat") {
      if (typeof leg.flatUsd === "number" && Number.isFinite(leg.flatUsd)) {
        flat += Math.max(0, leg.flatUsd);
      }
    } else if (leg.kind === "gas") {
      if (typeof leg.flatUsd === "number" && Number.isFinite(leg.flatUsd)) {
        flat += Math.max(0, leg.flatUsd);
      } else if (leg.flatWei) {
        const h = formatGasWeiHint(leg.flatWei);
        if (h) gasHint = h;
        else gasBare = true;
      } else {
        gasBare = true;
      }
      if (!gasNoteLabel) {
        const fromNote = parseGasNoteLabel(leg.note);
        if (fromNote) gasNoteLabel = fromNote;
      }
    }
  }
  const parts: string[] = [];
  if (sawPct) parts.push(formatPctFromBps(bps));
  if (flat > 0) parts.push(formatUsd(flat));
  if (gasHint) parts.push(gasHint);
  else if (gasBare) parts.push(gasNoteLabel ? `~${gasNoteLabel}` : "+gas");
  return parts.length ? parts.join(" · ") : null;
}

/** Live quote % wins when present. */
export function feeFacePreferLive(
  packFace: string | null,
  livePercent: number | null | undefined,
): string | null {
  if (livePercent != null && Number.isFinite(livePercent)) {
    const p =
      Math.abs(livePercent - Math.round(livePercent)) < 1e-6
        ? `${Math.round(livePercent)}%`
        : `${livePercent.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}%`;
    return `${p} live`;
  }
  return packFace;
}

/** DEX pool planning face (PulseX V2-ish). */
export const DEX_POOL_FEE_FACE = "~0.30% pool";
