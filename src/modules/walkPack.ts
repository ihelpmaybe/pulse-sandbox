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

const MAX_WALK_STEPS = 256;
const MAX_CHART_BARS = 5000;
const MAX_JSON_DEPTH = 32;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isPlainRecord(x: unknown): x is Record<string, unknown> {
  if (typeof x !== "object" || x === null || Array.isArray(x)) return false;
  const proto = Object.getPrototypeOf(x);
  return proto === Object.prototype || proto === null;
}

function hasForbiddenKeys(rec: Record<string, unknown>): boolean {
  for (const key of Object.keys(rec)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
  }
  return false;
}

function isSafeJsonTree(value: unknown, depth = 0): boolean {
  if (depth > MAX_JSON_DEPTH) return false;
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every((item) => isSafeJsonTree(item, depth + 1));
  if (!isPlainRecord(value)) return false;
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) return false;
    const entry = value[key];
    if (entry !== undefined && !isSafeJsonTree(entry, depth + 1)) return false;
  }
  return true;
}

function isTableCell(value: unknown): value is TableCell {
  return value === null || typeof value === "string" || typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value));
}

function parseTable(raw: unknown): WalkPackTable | null {
  if (!isPlainRecord(raw) || hasForbiddenKeys(raw) || typeof raw.title !== "string" || !raw.title.trim()) return null;
  const { columns, rows } = raw;
  if (!Array.isArray(columns) || !columns.length || columns.length > 32 ||
      !columns.every(column => typeof column === "string" && column.trim())) return null;
  if (!Array.isArray(rows) || rows.length > 1000 ||
      !rows.every(row => Array.isArray(row) && row.length === columns.length && row.every(isTableCell))) return null;
  return {
    title: raw.title,
    columns: [...columns],
    rows: rows.map(row => [...row]),
  };
}

function parseChart(raw: unknown): WalkPackChart | null {
  if (!isPlainRecord(raw) || hasForbiddenKeys(raw) || typeof raw.symbol !== "string" || !raw.symbol.trim() ||
      typeof raw.interval !== "string" || !raw.interval.trim() ||
      !Array.isArray(raw.bars) || !raw.bars.length || raw.bars.length > MAX_CHART_BARS) return null;
  const bars: WalkPackBar[] = [];
  let previousTime = -1;
  for (const row of raw.bars) {
    if (!isPlainRecord(row) || hasForbiddenKeys(row)) return null;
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
  if (!isPlainRecord(data)) return null;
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
  if (!isPlainRecord(data)) return false;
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
  if (!isPlainRecord(raw) || hasForbiddenKeys(raw)) return null;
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
  if (raw.params !== undefined) {
    if (!isPlainRecord(raw.params) || hasForbiddenKeys(raw.params)) return null;
    const params: Record<string, string | number | boolean> = Object.create(null);
    for (const [k, v] of Object.entries(raw.params)) {
      if (typeof v === "number" && !Number.isFinite(v)) return null;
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
  if (!isPlainRecord(data) || hasForbiddenKeys(data)) return null;
  if (data.v !== undefined && data.v !== WALK_PACK_VERSION) return null;
  if (isDeskPersistMislabeledAsWalk(data)) return null;
  const walkRaw = data.walk;
  if (!isPlainRecord(walkRaw) || hasForbiddenKeys(walkRaw) || typeof walkRaw.id !== "string" || !walkRaw.id.trim()) return null;
  if (!Array.isArray(walkRaw.steps) || walkRaw.steps.length > MAX_WALK_STEPS) return null;
  const steps: RouteWalkStep[] = [];
  for (const s of walkRaw.steps) {
    const step = parseStep(s);
    if (!step) return null;
    steps.push(step);
  }
  if (rejectUnknownWalkKinds(steps)) return null;
  const provRaw = data.provenance;
  if (!isPlainRecord(provRaw) || hasForbiddenKeys(provRaw)) return null;
  if (typeof provRaw.generatedAt !== "string" || !provRaw.generatedAt.trim()) return null;
  if (typeof provRaw.generator !== "string" || !provRaw.generator.trim()) return null;
  if (typeof provRaw.chainId !== "number" || !Number.isSafeInteger(provRaw.chainId) || provRaw.chainId <= 0) return null;
  if (!Array.isArray(provRaw.sources) || !provRaw.sources.every((x): x is string => typeof x === "string")) return null;
  const provenance: WalkPackProvenance = {
    generatedAt: provRaw.generatedAt,
    generator: provRaw.generator,
    chainId: provRaw.chainId,
    sources: [...provRaw.sources],
  };
  if (provRaw.sha256 !== undefined) {
    if (typeof provRaw.sha256 !== "string") return null;
    provenance.sha256 = provRaw.sha256;
  }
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

  if (data.data !== undefined) {
    if (!isPlainRecord(data.data) || hasForbiddenKeys(data.data)) return null;
    const dataBlock: WalkPackData = {};
    if (data.data.table !== undefined) {
      const table = parseTable(data.data.table);
      if (!table) return null;
      dataBlock.table = table;
    }
    if (data.data.chart !== undefined) {
      const chart = parseChart(data.data.chart);
      if (!chart) return null;
      dataBlock.chart = chart;
    }
    if (data.data.bag !== undefined) {
      if (!isPlainRecord(data.data.bag) || data.data.bag.v !== 1 || !isSafeJsonTree(data.data.bag)) return null;
      dataBlock.bag = data.data.bag as DeskBagSnapshot;
    }
    if (data.data.corridor !== undefined) {
      if (!isSafeJsonTree(data.data.corridor)) return null;
      dataBlock.corridor = data.data.corridor;
    }
    if (Object.keys(dataBlock).length) pack.data = dataBlock;
  }

  if (data.audit !== undefined) {
    if (!isPlainRecord(data.audit) || hasForbiddenKeys(data.audit) || typeof data.audit.status !== "string") {
      return null;
    }
    const st = data.audit.status;
    if (st !== "pass" && st !== "warn" && st !== "fail") return null;
    pack.audit = {
      status: st,
      notes: typeof data.audit.notes === "string" ? data.audit.notes : undefined,
      at: typeof data.audit.at === "string" ? data.audit.at : undefined,
    };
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
