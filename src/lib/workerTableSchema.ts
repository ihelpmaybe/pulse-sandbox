/**
 * worker-table-v1 contract — desk client rejects malformed worker payloads.
 */
import type { WorkerTable } from "./workerContract";

export const WORKER_TABLE_SCHEMA_ID = "worker-table-v1" as const;

export type WorkerTableEnvelope = WorkerTable & {
  schemaId?: typeof WORKER_TABLE_SCHEMA_ID;
};

export function parseWorkerTableEnvelope(raw: unknown): WorkerTableEnvelope | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Record<string, unknown>;
  if (typeof t.id !== "string" || typeof t.title !== "string") return null;
  if (!Array.isArray(t.columns) || !Array.isArray(t.rows)) return null;
  for (const col of t.columns) {
    if (!col || typeof col !== "object") return null;
    const c = col as Record<string, unknown>;
    if (typeof c.key !== "string" || typeof c.label !== "string") return null;
  }
  const schemaId = t.schemaId;
  if (schemaId !== undefined && schemaId !== WORKER_TABLE_SCHEMA_ID) return null;
  return raw as WorkerTableEnvelope;
}