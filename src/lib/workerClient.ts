/**
 * Thin fetch client for localhost research worker — never calls arbitrary hosts.
 */
import { isLanOrLocal } from "./rpcUrlPolicy";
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
  return workerGet<WorkerHealth>(base, "/health");
}

export async function fetchWorkerCommands(
  base = DEFAULT_WORKER_BASE,
): Promise<WorkerListCommands | null> {
  return workerGet<WorkerListCommands>(base, "/commands");
}

export async function fetchWorkerTable(
  base: string,
  tableId: string,
): Promise<WorkerTable | null> {
  return workerGet<WorkerTable>(base, `/tables/${encodeURIComponent(tableId)}`);
}