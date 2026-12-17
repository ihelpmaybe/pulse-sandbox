import type { Edge, Node } from "@xyflow/react";
import type { AddressSource } from "./DeskContext";
import { MODULE_REGISTRY, lockedDeskNodes } from "../modules/registry";
import { placeNearDeskAnchor } from "./placeNearFlow";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";
import { deskSnapshotField } from "./deskSnapshotField";
export { downloadJson } from "../lib/downloadJsonExport";
import {
  dropEdgesToMissing,
  normalizePersistedNodes,
  sanitizePersistedEdges,
  sanitizePersistedNodes,
} from "./deskPersistSanitize";
export {
  LAST_QUOTE_MAX_BYTES,
  normalizePersistedNodes,
  stripHugeLastQuote,
  stripPersistLastQuote,
} from "./deskPersistSanitize";

/**
 * localStorage key for desk snapshot.
 * Schema `v: 1` — bump version + add migrate branch in `validatePersist` when shape changes.
 */
import { DESK_STORAGE_KEY } from "./blankStart";

export {
  BLANK_START_KEY,
  DESK_STORAGE_KEY,
  takeBlankStart,
} from "./blankStart";

export type DeskPersistStrip = {
  rpcUrl: string;
  coinId: string;
  address: string | null;
  derivationPath: string | null;
  addressSource?: AddressSource;
  /** Desk chain mode (369 Pulse · 1 ETH). Legacy snaps omit → Pulse. */
  chainId?: number;
  /** Pack spot-checks prefer attached mini RPC when desk export carries this flag. */
  preferMiniRpcForPackAudit?: boolean;
};

export type DeskPersistV1 = {
  v: 1;
  nodes: Node[];
  edges: Edge[];
  desk?: DeskPersistStrip;
};

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null;
}

function parseDeskStrip(raw: unknown): DeskPersistStrip | undefined {
  if (!isRecord(raw)) return undefined;
  if (typeof raw.rpcUrl !== "string" || typeof raw.coinId !== "string") {
    return undefined;
  }
  const source = raw.addressSource;
  const addressSource: AddressSource | undefined =
    source === "trezor" || source === "lab" || source === "injected"
      ? source
      : undefined;

  return {
    rpcUrl: raw.rpcUrl,
    coinId: raw.coinId,
    address: typeof raw.address === "string" ? raw.address : null,
    derivationPath:
      typeof raw.derivationPath === "string" ? raw.derivationPath : null,
    addressSource,
    chainId:
      typeof raw.chainId === "number" && Number.isFinite(raw.chainId) && raw.chainId > 0
        ? Math.floor(raw.chainId)
        : undefined,
    preferMiniRpcForPackAudit: raw.preferMiniRpcForPackAudit === true ? true : undefined,
  };
}

/**
 * Optional notice when import JSON omits schema version — still imports when shape matches v1.
 */
export function importDeskVersionNotice(data: unknown): string | null {
  if (!isRecord(data)) return null;
  if (data.v === undefined) {
    return "Desk file has no version (v) field — importing as current format (v1).";
  }
  if (data.v !== 1) {
    return `Desk file version ${String(data.v)} is not supported (expected v: 1). Import cancelled.`;
  }
  return null;
}

/** Validates JSON shape; returns null if nodes array missing or unsupported version. */
export function validatePersist(data: unknown): DeskPersistV1 | null {
  if (!isRecord(data)) return null;
  if (data.v !== undefined && data.v !== 1) return null;
  if (!Array.isArray(data.nodes)) return null;
  if (!Array.isArray(data.edges)) return null;
  return {
    v: 1,
    nodes: data.nodes as Node[],
    edges: data.edges as Edge[],
    desk: parseDeskStrip(data.desk),
  };
}

const LEGACY_RPC_ID = "rpc-pulsechain";
const NETWORK_ID = "network-pulsechain";

/** PulseChain mainnet — import rejects other chain desks. */
export const EXPECT_DESK_CHAIN_ID = 369;

/** Read chainId from locked network node (if stamped). */
export function readDeskChainId(nodes: Node[]): number | null {
  const net = nodes.find(
    (n) => n.id === NETWORK_ID || n.type === "network",
  );
  if (!net || !isRecord(net.data)) return null;
  const cid = net.data.chainId;
  return typeof cid === "number" && Number.isFinite(cid) ? cid : null;
}

/**
 * Plain-English reject when network node is stamped for a non-Pulse chain.
 * Missing chainId = legacy OK (ensureLockedCore restores Pulse core).
 */
export function importChainIdRejectReason(nodes: Node[]): string | null {
  const cid = readDeskChainId(nodes);
  if (cid === null || cid === EXPECT_DESK_CHAIN_ID) return null;
  return `This desk file is for chain ${cid}, not PulseChain (${EXPECT_DESK_CHAIN_ID}). Import cancelled.`;
}

/** Drop legacy RPC node; fold selectedUrl into network; rewrite edges. */
function migrateLegacyRpc(nodes: Node[], edges: Edge[]): {
  nodes: Node[];
  edges: Edge[];
} {
  const rpc = nodes.find((n) => n.id === LEGACY_RPC_ID);
  const rpcUrl =
    rpc && isRecord(rpc.data) && typeof rpc.data.selectedUrl === "string"
      ? rpc.data.selectedUrl
      : null;

  let nextNodes = nodes.filter((n) => n.id !== LEGACY_RPC_ID);
  nextNodes = nextNodes.map((n) => {
    if (n.id !== NETWORK_ID) return n;
    const data = isRecord(n.data) ? { ...n.data } : {};
    if (rpcUrl && typeof data.selectedUrl !== "string") {
      data.selectedUrl = rpcUrl;
    }
    if (typeof data.selectedUrl !== "string") {
      data.selectedUrl = DEFAULT_RPC_URL;
    }
    return { ...n, data };
  });

  const nextEdges = edges
    .filter((e) => e.id !== "e-net-rpc")
    .map((e) => {
      const source = e.source === LEGACY_RPC_ID ? NETWORK_ID : e.source;
      const target = e.target === LEGACY_RPC_ID ? NETWORK_ID : e.target;
      if (source === target) return null;
      return { ...e, source, target };
    })
    .filter((e): e is Edge => e != null);

  return { nodes: nextNodes, edges: nextEdges };
}

/** Canvas modules retired — Fee Map / Route Opt live in the topbar now. */
const TOPBAR_FEE_TYPES = new Set(["fee-map", "route-opt"]);

/** Restore missing registry cores and enforce their lock on saved nodes. */
export function ensureLockedCore(
  nodes: Node[],
  edges: Edge[],
): { nodes: Node[]; edges: Edge[] } {
  const migrated = migrateLegacyRpc(nodes, edges);
  const coreNodes = lockedDeskNodes();

  const pending = new Map(coreNodes.map((node) => [node.id, node]));
  const nextNodes = migrated.nodes.filter(
    (n) => !TOPBAR_FEE_TYPES.has(n.type ?? ""),
  ).map((node) => {
    if (!pending.delete(node.id)) return node;
    return { ...node, deletable: false };
  });
  nextNodes.push(...pending.values());

  const keepIds = new Set(nextNodes.map((n) => n.id));
  const nextEdges = migrated.edges.filter(
    (e) => keepIds.has(e.source) && keepIds.has(e.target),
  );

  return { nodes: nextNodes, edges: nextEdges };
}

/** One swap deck + Trezor. Piteas and 9mm stay on the shelf until added. */
export const STARTER_TRADE_IDS = ["trade-pulsex", "trezor-wallet"] as const;

/** Old start dumped these two extra swap decks. Strip them once from a saved map. */
const CANNED_EXTRA_TRADE_IDS = ["trade-piteas", "trade-9mm"] as const;
const PRUNE_EXTRA_TRADES_KEY = "pulse-sandbox-prune-extra-trades-v1";

/**
 * Network core plus one PulseX card and Trezor when missing.
 * Reset alone may leave network-only; Starter desk adds those two.
 */
export function ensureStarterDesk(
  nodes: Node[],
  edges: Edge[],
): { nodes: Node[]; edges: Edge[]; addedIds: string[] } {
  const core = ensureLockedCore(nodes, edges);
  let nextNodes = core.nodes;
  const addedIds: string[] = [];
  let dropIndex = nextNodes.length;

  for (const id of STARTER_TRADE_IDS) {
    if (nextNodes.some((n) => n.id === id)) continue;
    const mod = MODULE_REGISTRY.find((m) => m.id === id);
    if (!mod) continue;
    dropIndex += 1;
    const position = placeNearDeskAnchor(nextNodes, dropIndex);
    nextNodes = [...nextNodes, mod.make(position)];
    addedIds.push(id);
  }

  return { nodes: nextNodes, edges: core.edges, addedIds };
}

/**
 * First open after this change: if a saved desk still has the canned Piteas + 9mm
 * pair, take those two cards off and write the map back. Adding them later sticks.
 */
function dropCannedExtraTrades(snapshot: DeskPersistV1): DeskPersistV1 {
  if (typeof localStorage === "undefined") return snapshot;
  try {
    if (localStorage.getItem(PRUNE_EXTRA_TRADES_KEY) === "1") return snapshot;
    localStorage.setItem(PRUNE_EXTRA_TRADES_KEY, "1");
  } catch {
    return snapshot;
  }
  const drop = new Set<string>(CANNED_EXTRA_TRADE_IDS);
  if (!snapshot.nodes.some((n) => drop.has(n.id))) return snapshot;
  const nodes = snapshot.nodes.filter((n) => !drop.has(n.id));
  const keep = new Set(nodes.map((n) => n.id));
  const edges = snapshot.edges.filter(
    (e) => keep.has(e.source) && keep.has(e.target),
  );
  const next = { ...snapshot, nodes, edges };
  saveToLocalStorage(next);
  return next;
}

export function buildSnapshot(
  nodes: Node[],
  edges: Edge[],
  desk?: DeskPersistStrip,
): DeskPersistV1 {
  return { v: 1, nodes: normalizePersistedNodes(nodes), edges, desk };
}

export function saveToLocalStorage(snapshot: DeskPersistV1): void {
  try {
    localStorage.setItem(DESK_STORAGE_KEY, JSON.stringify(snapshot, deskSnapshotField));
  } catch {
    /* quota / private mode */
  }
}

function clearCorruptLocalStorage(): void {
  try {
    localStorage.removeItem(DESK_STORAGE_KEY);
  } catch {
    /* quota / private mode */
  }
}

export function loadFromLocalStorage(): DeskPersistV1 | null {
  try {
    const raw = localStorage.getItem(DESK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = validatePersist(JSON.parse(raw, deskSnapshotField) as unknown);
    if (!parsed) {
      clearCorruptLocalStorage();
      return null;
    }
    const safeNodes = sanitizePersistedNodes(parsed.nodes);
    const safeEdges = sanitizePersistedEdges(parsed.edges);
    const revived = normalizePersistedNodes(safeNodes);
    const core =
      revived.length === 0
        ? { nodes: [] as Node[], edges: [] as Edge[] }
        : ensureLockedCore(revived, safeEdges);
    return dropCannedExtraTrades({
      ...parsed,
      nodes: core.nodes,
      edges: dropEdgesToMissing(core.nodes, core.edges),
    });
  } catch {
    clearCorruptLocalStorage();
    return null;
  }
}

const MAX_IMPORT_FILE_BYTES = 10 * 1024 * 1024;

/**
 * Import JSON export — same path as load: validate → revive lastQuote on nodes →
 * `migrateLegacyRpc` via `ensureLockedCore` (fold legacy rpc-pulsechain into network).
 * Wrong chainId → alert (plain English) + null (no App toast dependency).
 */
export async function parseImportFile(
  file: File,
  nodeTypes: Readonly<Record<string, unknown>>,
): Promise<DeskPersistV1 | null> {
  try {
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      if (typeof window !== "undefined" && typeof window.alert === "function") {
        window.alert("Import cancelled. Desk file exceeds the 10 MB limit.");
      }
      return null;
    }
    const text = await file.text();
    const raw = JSON.parse(text, deskSnapshotField) as unknown;
    const versionNotice = importDeskVersionNotice(raw);
    if (versionNotice?.includes("cancelled")) {
      if (typeof window !== "undefined" && typeof window.alert === "function") {
        window.alert(versionNotice);
      }
      return null;
    }
    if (versionNotice) {
      console.warn(versionNotice);
      if (
        typeof window !== "undefined" &&
        typeof window.alert === "function"
      ) {
        window.alert(versionNotice);
      }
    }
    const parsed = validatePersist(raw);
    if (!parsed || !parsed.nodes.every(n => n && typeof n.id === "string" &&
      n.position && Number.isFinite(n.position.x) && Number.isFinite(n.position.y) && isRecord(n.data)) ||
      !parsed.edges.every(e => e && typeof e.source === "string" && typeof e.target === "string")) {
      throw new Error("Invalid desk snapshot");
    }
    const unsupported = parsed.nodes.find(node =>
      !(node.id === LEGACY_RPC_ID && node.type === "rpc") &&
      !(typeof node.type === "string" && Object.prototype.hasOwnProperty.call(nodeTypes, node.type))
    );
    if (unsupported) {
      if (typeof window !== "undefined") {
        const kind = typeof unsupported.type === "string" ? unsupported.type : "(missing or invalid)";
        window.alert(`Import cancelled. Unsupported desk node type: ${kind}.`);
      }
      return null;
    }
    const chainReject = importChainIdRejectReason(parsed.nodes);
    if (chainReject) {
      if (typeof window !== "undefined" && typeof window.alert === "function") {
        window.alert(chainReject);
      }
      return null;
    }
    const revived = normalizePersistedNodes(parsed.nodes);
    const core = revived.length ? ensureLockedCore(revived, parsed.edges) : { nodes: [], edges: [] };
    return {
      ...parsed,
      nodes: core.nodes,
      edges: dropEdgesToMissing(core.nodes, core.edges),
    };
  } catch {
    if (typeof window !== "undefined") window.alert("Import cancelled. Choose a valid desk JSON export with nodes and edges.");
    return null;
  }
}
