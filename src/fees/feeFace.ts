/**
 * Compact fee string for card title-row — from pack legs or live quote %.
 */
import { formatPls } from "../lib/ethBalance";
import type { FeeLeg } from "./types";

function formatPctFromBps(bps: number): string {
  const pct = bps / 100;
  if (Number.isInteger(pct)) return `${pct}%`;
  return `${pct.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}%`;
}

function formatUsd(n: number): string {
  if (n > 0 && n < 0.0001) return "<$0.0001";
  if (n > 0 && n < 0.01) {
    return `$${n.toFixed(4).replace(/0+$/, "").replace(/\.$/, "")}`;
  }
  if (Number.isInteger(n)) return `$${n}`;
  return `$${n.toFixed(2)}`;
}

function parseGasNoteLabel(note: string | undefined): string | null {
  if (!note) return null;
  const m = note.match(/gas\s*@\s*([^·]+)/i);
  return m?.[1]?.trim() || null;
}

function parsePositiveWei(flatWei: string): bigint | null {
  const trimmed = flatWei.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  try {
    const wei = BigInt(trimmed);
    return wei > 0n ? wei : null;
  } catch {
    return null;
  }
}

function trimDecimalZeroes(s: string): string {
  return s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s;
}

/** Format native PLS gas total (wei) with adaptive precision — never truncates to ~0.000. */
function formatGasWeiTotal(wei: bigint): string | null {
  if (wei <= 0n) return null;
  if (wei >= 10n ** 18n) {
    return `~${trimDecimalZeroes(formatPls(wei, 2))} PLS gas`;
  }
  if (wei >= 10n ** 15n) {
    return `~${trimDecimalZeroes(formatPls(wei, 4))} PLS gas`;
  }
  if (wei >= 10n ** 12n) {
    return `~${trimDecimalZeroes(formatPls(wei, 6))} PLS gas`;
  }
  return "~<0.000001 PLS gas";
}

/** One-line face from FeeHop / pack legs (pct + flats + gas flag). */
export function feeFaceFromLegs(legs: readonly FeeLeg[] | undefined | null): string | null {
  if (!legs?.length) return null;
  let bps = 0;
  let sawPct = false;
  let flat = 0;
  let gasUsdTotal = 0;
  let gasWeiTotal = 0n;
  let gasBare = false;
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
      /* Prefer readable gas face (USD / wei) over a bare "+gas" chip; sum across legs without double-counting. */
      if (typeof leg.flatUsd === "number" && Number.isFinite(leg.flatUsd) && leg.flatUsd > 0) {
        gasUsdTotal += leg.flatUsd;
      } else if (leg.flatWei) {
        const wei = parsePositiveWei(leg.flatWei);
        if (wei !== null) gasWeiTotal += wei;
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
  const gasUsdFace = gasUsdTotal > 0 ? `~${formatUsd(gasUsdTotal)} gas` : null;
  const gasWeiFace = gasWeiTotal > 0n ? formatGasWeiTotal(gasWeiTotal) : null;
  if (gasUsdFace) parts.push(gasUsdFace);
  if (gasWeiFace) parts.push(gasWeiFace);
  if (gasBare) {
    if (!gasUsdFace && !gasWeiFace) {
      parts.push(gasNoteLabel ? `~${gasNoteLabel}` : "+gas");
    } else {
      parts.push("+gas");
    }
  }
  return parts.length ? parts.join(" · ") : null;
}

/** Live quote % wins when present. */
export function feeFacePreferLive(
  packFace: string | null,
  livePercent: number | null | undefined,
): string | null {
  if (livePercent != null && Number.isFinite(livePercent)) {
    const clean = Math.abs(livePercent) < 1e-6 ? 0 : livePercent;
    const p =
      Math.abs(clean - Math.round(clean)) < 1e-6
        ? `${Math.round(clean)}%`
        : `${clean.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}%`;
    return `${p} live`;
  }
  return packFace;
}

/** DEX pool planning face (PulseX V2-ish). */
export const DEX_POOL_FEE_FACE = "~0.30% pool";
