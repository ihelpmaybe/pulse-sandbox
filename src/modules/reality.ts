/**
 * Desk reality grades — HTTP up ≠ live product path.
 * Used by shelf badges + Reach board.
 */

export type RealityGrade = "live" | "door" | "local" | "down" | "unknown";

export const REALITY_LABELS: Record<RealityGrade, string> = {
  live: "live",
  door: "door",
  local: "local",
  down: "down",
  unknown: "?",
};

/** Static claim for shelf modules (re-probe can override door/local). */
export const MODULE_REALITY: Record<string, RealityGrade> = {
  "network-pulsechain": "live",
  "trade-pulsex": "live",
  "trade-hoodi": "live",
  "trade-test-market": "live",
  "trade-piteas": "live",
  "wallet-watch": "live",
  "wallet-revoke": "live",
  "trezor-from": "local",
  "trezor-to": "local",
  "wallet-send": "live",
  "tx-history": "live",
  "pulse-explorer": "live",
  "fee-map-main": "live",
  "route-opt-main": "local",
  "trade-pulsex-lp": "live",
  "pulse-coins": "live",
  "pulse-bubbles": "live",
  "entry-liberty": "live",
  "desk-reach": "live",
  research: "local",
  "ecosystem-atlas": "local",
  "ecosystem-stats": "live",

  // Ours face = local product; remote portfolio peers stay door UX in-node
  "pulse-portfolio": "local",
  "pulse-bridge": "door",
  "bridge-provex": "door",
  "entry-0xcoast": "door",
  "entry-kraken": "door",
  "onramp-coinbase": "door",
  "entry-rampnow": "door",
  "entry-changenow": "live",
  "entry-simpleswap": "door",
  "entry-rubic": "live",
  // In-module Hyperlane IGP quote path (parity with Liberty live)
  "entry-pulseswap": "live",
  "entry-tokensexpress": "down",
  "trade-9mm": "live",
  "trade-grid": "local",
  "pulse-hex": "live",
  "hex-icosa": "live",
  "lend-liquidloans": "live",
  "lend-phiat": "live",
  "lend-powercity": "live",
  "phux-vault": "live",
  "perp-phame": "live",
  "pulse-nft": "live",

  "trezor-suite": "local",
  "trezor-wallet": "local",
  "pulse-perch": "local",
};

/** Blockscout desk reach — both must pass; getabi alone ≠ live shelf path. */
export const BLOCKSCOUT_REACH_PROBE_IDS = ["api-scan", "api-scan-getabi"] as const;

const PULSE_EXPLORER_MODULE_ID = "pulse-explorer";

/** True only when eth_blockNumber + verified getabi probes both succeeded. */
export function blockscoutReachOk(rows: ReachProbeRow[]): boolean {
  const byId = new Map(rows.map((r) => [r.id, r.ok]));
  return BLOCKSCOUT_REACH_PROBE_IDS.every((id) => byId.get(id) === true);
}

/** Desk Reach HTTP probe → module id (door/local down only; never live promote). */
export const DESK_REACH_PROBE_TO_MODULE: Record<string, string> = {
  bridge: "pulse-bridge",
  provex: "bridge-provex",
  coast: "entry-0xcoast",
  simpleswap: "entry-simpleswap",
  "pulseswap-bridge": "entry-pulseswap",
  tokensex: "entry-tokensexpress",
  suite: "trezor-suite",
  "trezor-bridge": "trezor-wallet",
  "ours-portfolio": "pulse-portfolio",
  "local-rpc": "lite-rpc",
};

export type ReachProbeRow = {
  id: string;
  ok: boolean;
  claim: string;
};

function probeOutcome(row: ReachProbeRow): string {
  if (!row.ok) return "probe failed";
  if (row.claim === "door") return "door reachable";
  if (row.claim === "local") return "local service reachable";
  return "endpoint reachable";
}

/** Keep the latest reach probe visible alongside independent module evidence. */
export function reachClaimEvidence(row: ReachProbeRow): string {
  const outcome = probeOutcome(row);
  const moduleId = DESK_REACH_PROBE_TO_MODULE[row.id];
  if (moduleId && isOnChainLive(moduleId)) {
    return `${outcome} · module contract read verified`;
  }
  return outcome;
}

/** Runtime promote door → live when on-chain fee eth_call succeeds. */
const ON_CHAIN_LIVE = new Set<string>();
/** Local optional services (research worker) → live only while health OK. */
const LOCAL_SERVICE_LIVE = new Set<string>();
/** HTTP reach overlay — never stores `live`. */
const REACH_OVERLAY: Partial<Record<string, RealityGrade>> = {};
/** Live-path pipe rows (RPC publicnode / hosted lite) — for RpcCorner degraded. */
const REACH_PIPE: Partial<Record<string, boolean>> = {};
const realityListeners = new Set<() => void>();

/** Modules added on shelf without a MODULE_REALITY row (e.g. new entry-* bots). */
export function inferStaticReality(id: string): RealityGrade {
  if (id.startsWith("entry-") || id.startsWith("onramp-")) return "door";
  if (id.startsWith("eco-") || id.startsWith("hw-")) return "door";
  if (id.startsWith("trezor-")) return "local";
  return "unknown";
}

/** Static shelf claim (ignores reach overlay + on-chain promote). */
export function staticRealityForModule(id: string): RealityGrade {
  return MODULE_REALITY[id] ?? inferStaticReality(id);
}

function staticReality(id: string): RealityGrade {
  return staticRealityForModule(id);
}

/** True when grade is live only because getFee / protocolFee eth_call succeeded. */
export function isOnChainLive(id: string): boolean {
  return ON_CHAIN_LIVE.has(id);
}

/** Tooltip for shelf badge — includes eth_call reason when promoted. */
export function realityBadgeTitle(id: string, grade: RealityGrade): string {
  if (isOnChainLive(id) && grade === "live") {
    return "live — verified contract read · HTTP up alone is not live";
  }
  if (LOCAL_SERVICE_LIVE.has(id) && grade === "live") {
    return "live — local research worker health OK";
  }
  const titles: Record<RealityGrade, string> = {
    live: "live — real desk path (RPC, swap, or wired module)",
    door: "door — origin bookmark / fee pack only; HTTP up ≠ product live",
    local: "local — runs in the desk or through a service on this device",
    down: "down — last probe failed",
    unknown: "ungraded — no shelf claim yet",
  };
  return titles[grade];
}

export function subscribeReality(listener: () => void): () => void {
  realityListeners.add(listener);
  return () => {
    realityListeners.delete(listener);
  };
}

/** pulse-bridge + bridge-provex only — cleared on failed read. */
export function publishOnChainReality(moduleId: string, live: boolean): void {
  // Catalog doors always open an external site, even if its contract responds.
  if (moduleId.startsWith("eco-")) return;
  if (live) ON_CHAIN_LIVE.add(moduleId);
  else ON_CHAIN_LIVE.delete(moduleId);
  for (const fn of realityListeners) fn();
}

/** Research worker (and similar): local while down, live while /health OK. */
export function publishLocalServiceReality(moduleId: string, up: boolean): void {
  if (up) LOCAL_SERVICE_LIVE.add(moduleId);
  else LOCAL_SERVICE_LIVE.delete(moduleId);
  for (const fn of realityListeners) fn();
}

/**
 * Merge Desk Reach reprobe into shelf badges.
 * HTTP up ≠ live — only door→down, local up/down, down→door on recovery.
 */
/** True when last Reach said the default public RPC pipe is down. */
export function isPublicRpcReachDown(): boolean {
  return REACH_PIPE["rpc-publicnode"] === false;
}

/** True when last Reach said Project Pi lite hosted is up. */
export function isLiteHostedReachUp(): boolean {
  return REACH_PIPE["lite-rpc-hosted"] === true;
}

function applyBlockscoutExplorerOverlay(rows: ReachProbeRow[]): boolean {
  if (ON_CHAIN_LIVE.has(PULSE_EXPLORER_MODULE_ID)) return false;
  const scanOk = blockscoutReachOk(rows);
  let changed = false;
  if (!scanOk) {
    if (REACH_OVERLAY[PULSE_EXPLORER_MODULE_ID] !== "down") {
      REACH_OVERLAY[PULSE_EXPLORER_MODULE_ID] = "down";
      changed = true;
    }
  } else if (REACH_OVERLAY[PULSE_EXPLORER_MODULE_ID] !== undefined) {
    delete REACH_OVERLAY[PULSE_EXPLORER_MODULE_ID];
    changed = true;
  }
  return changed;
}

export function publishDeskReachOverlay(rows: ReachProbeRow[]): void {
  let changed = false;
  for (const row of rows) {
    if ((BLOCKSCOUT_REACH_PROBE_IDS as readonly string[]).includes(row.id)) {
      continue;
    }
    if (
      row.id === "rpc-publicnode" ||
      row.id === "lite-rpc-hosted" ||
      row.id === "local-rpc"
    ) {
      const prev = REACH_PIPE[row.id];
      if (prev !== row.ok) {
        REACH_PIPE[row.id] = row.ok;
        changed = true;
      }
    }
    const moduleId = DESK_REACH_PROBE_TO_MODULE[row.id];
    if (!moduleId) continue;
    const base = staticReality(moduleId);
    if (ON_CHAIN_LIVE.has(moduleId)) continue;

    const localProbe = row.claim === "local" || base === "local";
    if (localProbe) {
      const next: RealityGrade = row.ok ? "local" : "down";
      if (REACH_OVERLAY[moduleId] !== next) {
        REACH_OVERLAY[moduleId] = next;
        changed = true;
      }
      continue;
    }

    if (!row.ok) {
      if (REACH_OVERLAY[moduleId] !== "down") {
        REACH_OVERLAY[moduleId] = "down";
        changed = true;
      }
    } else if (base === "down") {
      if (REACH_OVERLAY[moduleId] !== "door") {
        REACH_OVERLAY[moduleId] = "door";
        changed = true;
      }
    } else if (REACH_OVERLAY[moduleId] !== undefined) {
      delete REACH_OVERLAY[moduleId];
      changed = true;
    }
  }
  if (applyBlockscoutExplorerOverlay(rows)) changed = true;
  if (changed) for (const fn of realityListeners) fn();
}

/** Stuck HTTP reach grades — does not clear on-chain eth_call promote. */
export function clearReachOverlays(): number {
  const keys = Object.keys(REACH_OVERLAY);
  if (keys.length === 0) return 0;
  for (const k of keys) delete REACH_OVERLAY[k];
  for (const fn of realityListeners) fn();
  return keys.length;
}

export function reachOverlayActiveCount(): number {
  return Object.keys(REACH_OVERLAY).length;
}

export function realityForModule(id: string): RealityGrade {
  if (ON_CHAIN_LIVE.has(id)) return "live";
  if (LOCAL_SERVICE_LIVE.has(id)) return "live";
  const base = staticReality(id);
  const overlay = REACH_OVERLAY[id];
  if (overlay) return overlay;
  return base === "live" ? "unknown" : base;
}

/**
 * Reach row helper — when static claim ≠ effective grade, show both.
 * Probe HTTP claim alone never implies shelf live.
 */
export function reachGradeDiff(
  probeId: string,
): { staticGrade: RealityGrade; effective: RealityGrade } | null {
  const moduleId = DESK_REACH_PROBE_TO_MODULE[probeId];
  if (!moduleId) return null;
  const staticGrade = staticRealityForModule(moduleId);
  const effective = realityForModule(moduleId);
  if (staticGrade === effective) return null;
  return { staticGrade, effective };
}
