/**
 * Walk + optional data pack envelope — separate from DeskPersistV1 (G2 allowlist).
 */
import type { DeskBagSnapshot } from "../desk/portfolioBagCache";
import { PULSE_DESK_CHAIN_ID } from "./rpc-endpoints";
import {
  ROUTE_WALK_ID,
  ROUTE_WALK_STEPS,
  type RouteWalkKind,
  type RouteWalkStep,
} from "./route-walk";

export type { RouteWalkKind, RouteWalkStep };

export const WALK_PACK_VERSION = 1 as const;

export const WALK_KIND_ALLOWLIST: readonly RouteWalkKind[] = [
  "door",
  "wallet",
  "bridge",
  "dex",
  "play",
  "stake",
  "lend",
  "chart",
  "data",
] as const;

const KIND_SET = new Set<string>(WALK_KIND_ALLOWLIST);

/** Ordered walk schema v1 — every step `kind` must be in this list. */
export function walkSchemaKindAllowlist(): readonly RouteWalkKind[] {
  return WALK_KIND_ALLOWLIST;
}

export type WalkPackProvenance = {
  generatedAt: string;
  generator: string;
  /** Human publisher label when distinct from generator id. */
  author?: string;
  chainId: number;
  sources: string[];
  sha256?: string;
  /** When true, pack audit jobs prefer {@link packAuditRpc} or live desk mini RPC. */
  preferAttachedMiniRpc?: boolean;
  packAuditRpc?: string;
};

export type WalkPackAudit = {
  status: "pass" | "warn" | "fail";
  notes?: string;
  at?: string;
};

export type WalkPackData = {
  table?: WalkPackTable;
  chart?: WalkPackChart;
  bag?: DeskBagSnapshot;
  /** Fee corridor export blob — FEE_SCHEMA_VERSION shape from corridorStorage. */
  corridor?: unknown;
};

export type WalkPackBar = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type WalkPackChart = { symbol: string; interval: string; bars: WalkPackBar[] };

type TableCell = string | number | boolean | null;
export type WalkPackTable = { title: string; columns: string[]; rows: TableCell[][] };

function isTableCell(value: unknown): value is TableCell {
  return value === null || typeof value === "string" || typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value));
}

function parseTable(raw: unknown): WalkPackTable | null {
  if (!isRecord(raw) || typeof raw.title !== "string" || !raw.title.trim()) return null;
  const { columns, rows } = raw;
  if (!Array.isArray(columns) || !columns.length || columns.length > 32 ||
      !columns.every(column => typeof column === "string" && column.trim())) return null;
  if (!Array.isArray(rows) || rows.length > 1000 ||
      !rows.every(row => Array.isArray(row) && row.length === columns.length && row.every(isTableCell))) return null;
  return { title: raw.title, columns, rows };
}

function parseChart(raw: unknown): WalkPackChart | null {
  if (!isRecord(raw) || typeof raw.symbol !== "string" || !raw.symbol.trim() ||
      typeof raw.interval !== "string" || !raw.interval.trim() ||
      !Array.isArray(raw.bars) || !raw.bars.length) return null;
  const bars: WalkPackBar[] = [];
  let previousTime = -1;
  for (const row of raw.bars) {
    if (!isRecord(row)) return null;
    const { time, open, high, low, close, volume } = row;
    if (typeof time !== "number" || !Number.isSafeInteger(time) || time <= previousTime ||
        typeof open !== "number" || typeof high !== "number" || typeof low !== "number" ||
        typeof close !== "number" || typeof volume !== "number" ||
        ![open, high, low, close, volume].every(Number.isFinite) ||
        volume < 0 || low > Math.min(open, close) || high < Math.max(open, close)) return null;
    bars.push({ time, open, high, low, close, volume });
    previousTime = time;
  }
  return { symbol: raw.symbol, interval: raw.interval, bars };
}

export type WalkPackWalk = {
  id: string;
  title?: string;
  steps: RouteWalkStep[];
};

export type WalkPackV1 = {
  v: typeof WALK_PACK_VERSION;
  walk: WalkPackWalk;
  data?: WalkPackData;
  provenance: WalkPackProvenance;
  audit?: WalkPackAudit;
};

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

export function rejectUnknownWalkKinds(
  steps: readonly RouteWalkStep[],
): string | null {
  for (const step of steps) {
    if (!KIND_SET.has(step.kind)) {
      return `Unknown walk step kind "${step.kind}" — import cancelled.`;
    }
  }
  return null;
}

export function importWalkVersionNotice(data: unknown): string | null {
  if (!isRecord(data)) return null;
  if (data.v === undefined) {
    return "Walk pack has no version (v) field — importing as current format (v1).";
  }
  if (data.v !== WALK_PACK_VERSION) {
    return `Walk pack version ${String(data.v)} is not supported (expected v: 1). Import cancelled.`;
  }
  return null;
}

/** Reject raw desk snapshots masquerading as walk packs. */
export function isDeskPersistMislabeledAsWalk(data: unknown): boolean {
  if (!isRecord(data)) return false;
  if (!("walk" in data) && Array.isArray(data.nodes) && Array.isArray(data.edges)) {
    return true;
  }
  return false;
}

export function walkPackChainRejectReason(
  pack: WalkPackV1,
): string | null {
  const cid = pack.provenance.chainId;
  if (cid !== PULSE_DESK_CHAIN_ID) {
    return `This walk pack is for chain ${cid}, not PulseChain (${PULSE_DESK_CHAIN_ID}). Import cancelled.`;
  }
  return null;
}

function parseStep(raw: unknown): RouteWalkStep | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== "string" || typeof raw.label !== "string") return null;
  if (typeof raw.detail !== "string") return null;
  if (typeof raw.kind !== "string" || !KIND_SET.has(raw.kind)) return null;
  const step: RouteWalkStep = {
    id: raw.id,
    label: raw.label,
    detail: raw.detail,
    kind: raw.kind as RouteWalkKind,
  };
  if (typeof raw.moduleId === "string") step.moduleId = raw.moduleId;
  if (isRecord(raw.params)) {
    const params: Record<string, string | number | boolean> = Object.create(null);
    for (const [k, v] of Object.entries(raw.params)) {
      if (
        typeof v === "string" ||
        typeof v === "number" ||
        typeof v === "boolean"
      ) {
        params[k] = v;
      }
    }
    if (Object.keys(params).length) step.params = params;
  }
  return step;
}

export function validateWalkPack(data: unknown): WalkPackV1 | null {
  if (!isRecord(data)) return null;
  if (data.v !== undefined && data.v !== WALK_PACK_VERSION) return null;
  if (isDeskPersistMislabeledAsWalk(data)) return null;
  const walkRaw = data.walk;
  if (!isRecord(walkRaw) || typeof walkRaw.id !== "string") return null;
  if (!Array.isArray(walkRaw.steps)) return null;
  const steps: RouteWalkStep[] = [];
  for (const s of walkRaw.steps) {
    const step = parseStep(s);
    if (!step) return null;
    steps.push(step);
  }
  if (rejectUnknownWalkKinds(steps)) return null;
  const provRaw = data.provenance;
  if (!isRecord(provRaw)) return null;
  if (typeof provRaw.generatedAt !== "string") return null;
  if (typeof provRaw.generator !== "string") return null;
  if (typeof provRaw.chainId !== "number") return null;
  if (!Array.isArray(provRaw.sources)) return null;
  const provenance: WalkPackProvenance = {
    generatedAt: provRaw.generatedAt,
    generator: provRaw.generator,
    chainId: provRaw.chainId,
    sources: provRaw.sources.filter((x): x is string => typeof x === "string"),
  };
  if (typeof provRaw.sha256 === "string") provenance.sha256 = provRaw.sha256;
  if (typeof provRaw.author === "string" && provRaw.author.trim()) {
    provenance.author = provRaw.author.trim();
  }
  if (provRaw.preferAttachedMiniRpc === true) provenance.preferAttachedMiniRpc = true;
  if (typeof provRaw.packAuditRpc === "string" && provRaw.packAuditRpc.trim()) {
    provenance.packAuditRpc = provRaw.packAuditRpc.trim();
  }

  const pack: WalkPackV1 = {
    v: WALK_PACK_VERSION,
    walk: {
      id: walkRaw.id,
      title: typeof walkRaw.title === "string" ? walkRaw.title : undefined,
      steps,
    },
    provenance,
  };

  if (isRecord(data.data)) {
    const dataBlock: WalkPackData = {};
    if ("table" in data.data) {
      const table = parseTable(data.data.table);
      if (!table) return null;
      dataBlock.table = table;
    }
    if ("chart" in data.data) {
      const chart = parseChart(data.data.chart);
      if (!chart) return null;
      dataBlock.chart = chart;
    }
    if (isRecord(data.data.bag) && data.data.bag.v === 1) {
      dataBlock.bag = data.data.bag as DeskBagSnapshot;
    }
    if ("corridor" in data.data) dataBlock.corridor = data.data.corridor;
    if (Object.keys(dataBlock).length) pack.data = dataBlock;
  }

  if (isRecord(data.audit) && typeof data.audit.status === "string") {
    const st = data.audit.status;
    if (st === "pass" || st === "warn" || st === "fail") {
      pack.audit = {
        status: st,
        notes: typeof data.audit.notes === "string" ? data.audit.notes : undefined,
        at: typeof data.audit.at === "string" ? data.audit.at : undefined,
      };
    }
  }

  return pack;
}

/** Built-in CEX walk pack for export/tests — no desk nodes required. */
export function builtinCexWalkPack(provenanceSha256?: string): WalkPackV1 {
  return {
    v: WALK_PACK_VERSION,
    walk: {
      id: ROUTE_WALK_ID,
      title: "Average CEX roundtrip",
      steps: [...ROUTE_WALK_STEPS],
    },
    provenance: {
      generatedAt: new Date().toISOString(),
      generator: "pulse-sandbox",
      chainId: PULSE_DESK_CHAIN_ID,
      sources: ["builtin:route-walk-cex"],
      sha256: provenanceSha256,
    },
  };
}
