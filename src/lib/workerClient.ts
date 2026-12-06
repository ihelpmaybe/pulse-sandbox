/**
 * Thin fetch client for localhost research worker — never calls arbitrary hosts.
 */
import { isLanOrLocal } from "./rpcUrlPolicy";
import { WORKER_CONTRACT_VERSION } from "./workerContract";
import type {
  WorkerHealth,
  WorkerListCommands,
  WorkerTable,
} from "./workerContract";

export const DEFAULT_WORKER_PORT = 8766;
export const DEFAULT_WORKER_BASE = `http://127.0.0.1:${DEFAULT_WORKER_PORT}`;

export function workerBaseAllowed(base: string): boolean {
  try {
    const url = new URL(base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (url.username || url.password) return false;
    return isLanOrLocal(url.hostname);
  } catch {
    return false;
  }
}

async function workerGet<T>(
  base: string,
  path: string,
  timeoutMs = 4_000,
): Promise<T | null> {
  if (!workerBaseAllowed(base)) return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${base.replace(/\/$/, "")}${path}`, {
      signal: ctrl.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export async function fetchWorkerHealth(
  base = DEFAULT_WORKER_BASE,
): Promise<WorkerHealth | null> {
  const health = await workerGet<WorkerHealth>(base, "/health");
  return health?.ok === true && health.contract === WORKER_CONTRACT_VERSION &&
    typeof health.version === "string" ? health : null;
}

export async function fetchWorkerCommands(
  base = DEFAULT_WORKER_BASE,
): Promise<WorkerListCommands | null> {
  const catalog = await workerGet<WorkerListCommands>(base, "/commands");
  return catalog && Array.isArray(catalog.commands) && catalog.commands.every(
    (command) => (command?.id === "health" || command?.id === "list_tables") &&
      typeof command.label === "string",
  ) ? catalog : null;
}

export async function fetchWorkerTable(
  base: string,
  tableId: string,
): Promise<(WorkerTable & { provenance: { readKind: "offchain-research" } }) | null> {
  const table = await workerGet<WorkerTable>(base, `/tables/${encodeURIComponent(tableId)}`);
  if (!table || table.id !== tableId || !Array.isArray(table.rows) || !Array.isArray(table.columns)) {
    return null;
  }
  return {
    ...table,
    provenance: {
      ...table.provenance,
      sources: table.provenance?.sources ?? [],
      readKind: "offchain-research",
    },
  };
}
