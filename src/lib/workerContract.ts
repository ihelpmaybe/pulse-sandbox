/**
 * Local research worker JSON contract (C1 spine) — desk types only, no Python import.
 */

export const WORKER_CONTRACT_VERSION = 1 as const;
export type WorkerPolicy = { signing: "human-only"; canBroadcast: false };

export type WorkerHealth = {
  ok: boolean;
  version: string;
  contract: typeof WORKER_CONTRACT_VERSION;
  policy?: WorkerPolicy;
  /** ISO timestamp from worker process. */
  at?: string;
  /** OpenBB / provider ids registered when worker is up. */
  providers?: string[];
};

export type WorkerTableColumn = {
  key: string;
  label: string;
  type?: "string" | "number" | "percent" | "wei";
};

export type WorkerTable = {
  /** Present when served by worker HTTP/MCP — matches schemas/worker-table-v1. */
  schemaId?: "worker-table-v1";
  id: string;
  title: string;
  columns: WorkerTableColumn[];
  rows: Record<string, string | number | null>[];
  provenance?: {
    readKind?: "offchain-research";
    sources: string[];
    chainId?: number;
    at?: string;
  };
};

export type WorkerCommand = {
  id: string;
  label: string;
  description?: string;
};

export type WorkerListCommands = {
  policy?: WorkerPolicy;
  commands: WorkerCommand[];
};
