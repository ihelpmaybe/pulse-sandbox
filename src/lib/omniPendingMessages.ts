const STORAGE_KEY = "pulse-sandbox-omni-pending-v1";
const MAX_ROWS = 12;

export type OmniPendingPhase =
  | "idle"
  | "loading-msg"
  | "fetching-sigs"
  | "waiting-sigs"
  | "ready"
  | "error"
  | "claimed";

export type OmniPendingMessageRow = {
  burnTx: string;
  phase: OmniPendingPhase;
  messageIdPreview?: string;
  updatedAt: string;
  addedAt: string;
};

export type OmniPendingStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

function readRows(storage: OmniPendingStorage): OmniPendingMessageRow[] {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (row): row is OmniPendingMessageRow =>
        row != null &&
        typeof row === "object" &&
        typeof (row as OmniPendingMessageRow).burnTx === "string" &&
        typeof (row as OmniPendingMessageRow).phase === "string",
    );
  } catch {
    return [];
  }
}

function writeRows(storage: OmniPendingStorage, rows: OmniPendingMessageRow[]): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(rows.slice(0, MAX_ROWS)));
}

function messagePreview(message: string): string | undefined {
  const s = message.trim().replace(/\s/g, "");
  if (s.length < 10) return undefined;
  const with0x = s.startsWith("0x") ? s : `0x${s}`;
  return `${with0x.slice(0, 10)}…${with0x.slice(-6)}`;
}

export function createOmniPendingStore(storage: OmniPendingStorage) {
  function list(): OmniPendingMessageRow[] {
    return readRows(storage).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  function upsert(args: {
    burnTx: string;
    phase: OmniPendingMessageRow["phase"];
    message?: string;
  }): OmniPendingMessageRow[] {
    const burnTx = args.burnTx.trim();
    if (!/^0x[a-fA-F0-9]{64}$/.test(burnTx)) return list();
    const now = new Date().toISOString();
    const rows = readRows(storage);
    const ix = rows.findIndex((r) => r.burnTx.toLowerCase() === burnTx.toLowerCase());
    const preview = args.message ? messagePreview(args.message) : undefined;
    if (ix >= 0) {
      rows[ix] = {
        ...rows[ix],
        phase: args.phase,
        messageIdPreview: preview ?? rows[ix].messageIdPreview,
        updatedAt: now,
      };
    } else {
      rows.unshift({
        burnTx,
        phase: args.phase,
        messageIdPreview: preview,
        addedAt: now,
        updatedAt: now,
      });
    }
    writeRows(storage, rows);
    return list();
  }

  function remove(burnTx: string): OmniPendingMessageRow[] {
    const target = burnTx.trim().toLowerCase();
    writeRows(
      storage,
      readRows(storage).filter((r) => r.burnTx.toLowerCase() !== target),
    );
    return list();
  }

  function clear(): void {
    storage.setItem(STORAGE_KEY, "[]");
  }

  return { list, upsert, remove, clear };
}

const defaultStorage: OmniPendingStorage =
  typeof localStorage !== "undefined" ? localStorage : { getItem: () => null, setItem: () => {} };

export const omniPendingStore = createOmniPendingStore(defaultStorage);

export function pendingPhaseLabel(phase: OmniPendingMessageRow["phase"]): string {
  switch (phase) {
    case "ready":
      return "Ready to claim";
    case "waiting-sigs":
    case "fetching-sigs":
      return "Pending validators";
    case "loading-msg":
      return "Loading message";
    case "error":
      return "Stuck / error";
    case "claimed":
      return "Claimed";
    default:
      return "Watching burn";
  }
}