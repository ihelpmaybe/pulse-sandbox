/**
 * Named corridor snapshots (Fee Map local only).
 */
import type { Corridor } from "./types";
import { FEE_SCHEMA_VERSION } from "./types";

export const FEE_CORRIDOR_STORAGE_KEY = "pulse-sandbox-fee-corridors-v1";

export type SavedCorridor = {
  name: string;
  savedAt: number;
  corridor: Corridor;
};

function cloneCorridor(c: Corridor): Corridor {
  return {
    ...c,
    hops: c.hops.map((h) => ({
      ...h,
      legs: h.legs.map((leg) => ({ ...leg })),
      liveStamp: h.liveStamp ? { ...h.liveStamp } : h.liveStamp,
    })),
    entry: c.entry
      ? { ...c.entry, legs: c.entry.legs.map((leg) => ({ ...leg })) }
      : c.entry,
    exit: c.exit ? { ...c.exit, legs: c.exit.legs.map((leg) => ({ ...leg })) } : c.exit,
  };
}

export function loadSavedCorridors(): SavedCorridor[] {
  try {
    const raw = localStorage.getItem(FEE_CORRIDOR_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (row): row is SavedCorridor =>
        typeof row === "object" &&
        row !== null &&
        typeof (row as SavedCorridor).name === "string" &&
        typeof (row as SavedCorridor).savedAt === "number" &&
        typeof (row as SavedCorridor).corridor === "object" &&
        (row as SavedCorridor).corridor !== null,
    );
  } catch {
    return [];
  }
}

export function hasSavedCorridorName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return false;
  return loadSavedCorridors().some((s) => s.name === trimmed);
}

const VALID_LEG_KINDS: ReadonlySet<string> = new Set([
  "pct",
  "flat",
  "gas",
  "slippage",
]);

function writeSavedCorridors(next: SavedCorridor[]): boolean {
  try {
    localStorage.setItem(FEE_CORRIDOR_STORAGE_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export function saveNamedCorridor(name: string, corridor: Corridor): SavedCorridor[] {
  const trimmed = name.trim();
  if (!trimmed) return loadSavedCorridors();
  const snap: SavedCorridor = {
    name: trimmed,
    savedAt: Date.now(),
    corridor: {
      ...cloneCorridor(corridor),
      schemaVersion: corridor.schemaVersion ?? FEE_SCHEMA_VERSION,
    },
  };
  const existing = loadSavedCorridors().filter((s) => s.name !== trimmed);
  const next = [...existing, snap].sort((a, b) => b.savedAt - a.savedAt).slice(0, 24);
  writeSavedCorridors(next);
  return next;
}

/** Downloadable corridor snapshot (Fee Map export). */
export function corridorExportPayload(corridor: Corridor, name?: string) {
  return {
    exportedAt: Date.now(),
    name: name?.trim() || corridor.label || corridor.id,
    schemaVersion: corridor.schemaVersion ?? FEE_SCHEMA_VERSION,
    amountInDecimals: corridor.amountInDecimals ?? 18,
    planningPriceUsd: corridor.planningPriceUsd,
    corridor: cloneCorridor(corridor),
  };
}

export function deleteSavedCorridor(name: string): SavedCorridor[] {
  const next = loadSavedCorridors().filter((s) => s.name !== name);
  writeSavedCorridors(next);
  return next;
}

export function renameSavedCorridor(
  oldName: string,
  newName: string,
): { saved: SavedCorridor[]; ok: boolean; reason?: string } {
  const from = oldName.trim();
  const to = newName.trim();
  if (!from || !to) {
    return { saved: loadSavedCorridors(), ok: false, reason: "Name required" };
  }
  if (from === to) {
    return { saved: loadSavedCorridors(), ok: true };
  }
  const list = loadSavedCorridors();
  const row = list.find((s) => s.name === from);
  if (!row) {
    return { saved: list, ok: false, reason: `No saved corridor “${from}”` };
  }
  if (list.some((s) => s.name === to)) {
    return { saved: list, ok: false, reason: `“${to}” already saved — pick another name` };
  }
  const snap: SavedCorridor = { ...row, name: to, savedAt: Date.now() };
  const next = [...list.filter((s) => s.name !== from), snap].sort(
    (a, b) => b.savedAt - a.savedAt,
  );
  if (!writeSavedCorridors(next)) {
    return { saved: list, ok: false, reason: "Storage unavailable — could not save rename" };
  }
  return { saved: next, ok: true };
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null;
}

function isValidLeg(leg: unknown): boolean {
  return (
    isRecord(leg) &&
    typeof leg.id === "string" &&
    typeof leg.label === "string" &&
    typeof leg.kind === "string" &&
    VALID_LEG_KINDS.has(leg.kind)
  );
}

function isValidPhase(phase: unknown): boolean {
  if (phase === undefined) return true;
  return isRecord(phase) && Array.isArray(phase.legs) && phase.legs.every(isValidLeg);
}

/** Parse export JSON (or bare corridor) for Fee Map import. */
export function parseCorridorImportPayload(raw: unknown): Corridor | null {
  if (!isRecord(raw)) return null;
  const inner = isRecord(raw.corridor) ? raw.corridor : raw;
  if (!isRecord(inner)) return null;
  if (!Array.isArray(inner.hops)) return null;
  if (typeof inner.id !== "string" || typeof inner.label !== "string") {
    return null;
  }
  const hopsOk = inner.hops.every(
    (h) =>
      isRecord(h) &&
      typeof h.id === "string" &&
      typeof h.label === "string" &&
      Array.isArray(h.legs) &&
      h.legs.every(isValidLeg),
  );
  if (!hopsOk) return null;
  if (!isValidPhase(inner.entry) || !isValidPhase(inner.exit)) return null;
  const cloned = cloneCorridor(inner as Corridor);
  if (
    cloned.amountInDecimals !== undefined &&
    (!Number.isInteger(cloned.amountInDecimals) ||
      cloned.amountInDecimals < 0 ||
      cloned.amountInDecimals > 36)
  ) {
    cloned.amountInDecimals = 18;
  }
  return cloned;
}

/** Plain-English reason when `parseCorridorImportPayload` returns null. */
export function corridorImportFailureMessage(raw: unknown): string {
  if (raw === null || raw === undefined) {
    return "Import failed — file was empty";
  }
  let text: string;
  try {
    text = typeof raw === "string" ? raw : JSON.stringify(raw);
  } catch {
    return "Import failed — not readable JSON";
  }
  if (text.length > 8000) {
    return "Import failed — file too large for a corridor snapshot";
  }
  if (!isRecord(raw)) {
    return "Import failed — expected a JSON object, not a list or bare value";
  }
  const inner = isRecord(raw.corridor) ? raw.corridor : raw;
  if (!isRecord(inner)) {
    return "Import failed — missing corridor object";
  }
  if (!Array.isArray(inner.hops)) {
    return "Import failed — not a Fee Map corridor (no hops array)";
  }
  if (typeof inner.id !== "string" || typeof inner.label !== "string") {
    return "Import failed — corridor needs id and label fields";
  }
  return "Import failed — hop shape invalid (each hop needs id, label, legs)";
}