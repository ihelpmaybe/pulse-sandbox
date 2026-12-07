import { keccak256, stringToBytes } from "viem";
import type { ModuleDef, ShelfModuleRow } from "./registryTypes";
import { moduleManifest } from "./moduleManifest";
import { moduleAuditResult } from "./moduleAudit";

export type ModuleAuditSnapshot = {
  moduleVersion: string;
  manifestHash: string;
  verdict: string;
  at: string;
};

export const MODULE_AUDIT_STORAGE_KEY = "pulse-sandbox-module-audit-v1";

function readStore(): Record<string, ModuleAuditSnapshot> {
  if (typeof localStorage === "undefined") return {};
  try {
    const raw = localStorage.getItem(MODULE_AUDIT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== "object" || parsed === null) return {};
    return parsed as Record<string, ModuleAuditSnapshot>;
  } catch {
    return {};
  }
}

function writeStore(store: Record<string, ModuleAuditSnapshot>): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(MODULE_AUDIT_STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* quota / private mode */
  }
}

export function manifestHashForModule(module: ModuleDef): string {
  return keccak256(stringToBytes(JSON.stringify(moduleManifest(module))));
}

export function snapshotFromModule(
  module: ModuleDef,
  registry: readonly ShelfModuleRow[],
): ModuleAuditSnapshot {
  const { verdict } = moduleAuditResult(module, registry);
  return {
    moduleVersion: module.moduleVersion ?? "Undeclared",
    manifestHash: manifestHashForModule(module),
    verdict,
    at: new Date().toISOString(),
  };
}

export function loadModuleAuditSnapshot(
  moduleId: string,
): ModuleAuditSnapshot | null {
  const row = readStore()[moduleId];
  if (!row || typeof row.manifestHash !== "string") return null;
  return row;
}

export function saveModuleAuditSnapshot(
  moduleId: string,
  snap: ModuleAuditSnapshot,
): void {
  const store = readStore();
  store[moduleId] = snap;
  writeStore(store);
}

/** Plain-English lines when manifest or verdict changed since last audit. */
export function formatAuditSnapshotDiff(
  prev: ModuleAuditSnapshot | null,
  next: ModuleAuditSnapshot,
): string[] {
  if (!prev) return [];
  const lines: string[] = [];
  if (prev.moduleVersion !== next.moduleVersion) {
    lines.push(`Module version ${prev.moduleVersion} → ${next.moduleVersion}.`);
  }
  if (prev.manifestHash !== next.manifestHash) {
    lines.push("Shelf manifest hash changed since last audit.");
  }
  if (prev.verdict !== next.verdict) {
    lines.push(`Registry verdict ${prev.verdict} → ${next.verdict}.`);
  }
  return lines;
}