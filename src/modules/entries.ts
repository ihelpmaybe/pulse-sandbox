/**
 * Entry corridor modules (shelf ids `entry-*`).
 * Fee defaults from `lab/fees/ramps-INDEX.md` · `lab/fees/bridges.md` · `memory/crypto/deeplinks.json`.
 */
import type { FeeHopRole } from "../fees/types";
import type { OnrampFeeFields, OnrampNodeData, OnrampVenueId } from "./onramp";
import { ENTRY_DOOR_MODULE, buildOnrampFeeHop } from "./onramp";
import type { ShelfGroup, ShelfSubgroup } from "./shelf";

export type EntryDef = {
  moduleId: string;
  venueId: OnrampVenueId;
  shelfLabel: string;
  venueLabel: string;
  origin: string;
  corridorNote: string;
  fees: OnrampFeeFields;
  hopId: string;
  /** Fee Map hop role when not a fiat on-ramp leg (bridges / aggregators). */
  hopRole?: FeeHopRole;
  law?: string;
  claimGrade?: string;
  shelfGroup: ShelfGroup;
  shelfSubgroup: ShelfSubgroup;
  /**
   * Desk corridor class.
   * - pulse-native: lands on Pulse (skip ETH/Omni) — Coast, Old Glory
   * - cex-evm: CEX withdraw → ETH RPC → Omni → Pulse
   * - other: bridge/instant/P2P (existing edge tables)
   */
  corridor?: "pulse-native" | "cex-evm" | "other";
};

export const ENTRY_LIBERTY: EntryDef = {
  moduleId: "entry-liberty",
  venueId: "liberty",
  shelfLabel: "Liberty Swap",
  venueLabel: "Liberty Swap",
  origin: "https://libertyswap.finance",
  corridorNote: "L1/L2 USDC → Pulse · ~0.3% in + origin gas",
  fees: { spreadBps: 30, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-liberty",
  shelfGroup: "bridge",
  shelfSubgroup: "bridge",
};

export const ENTRY_0XCOAST: EntryDef = {
  moduleId: "entry-0xcoast",
  venueId: "0xcoast",
  shelfLabel: "0xCoast",
  venueLabel: "0xCoast",
  origin: "https://app.0xcoast.com",
  corridorNote: "Pulse-native · US bank Buy · ~1% · PLS on Pulse (no ETH hop)",
  law: "US bank on-ramp · deep-link · manual fee pack · no public quote API",
  claimGrade: "inferred",
  fees: { spreadBps: 100, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-0xcoast",
  shelfGroup: "buy",
  shelfSubgroup: "fiat",
  corridor: "pulse-native",
};

/** US bank · Pulse-aligned · NxtGen crypto not live yet (door / placeholder). */
export const ENTRY_OLD_GLORY: EntryDef = {
  moduleId: "entry-oldglory",
  venueId: "oldglory",
  shelfLabel: "Old Glory Bank",
  venueLabel: "Old Glory Bank",
  origin: "https://oldglorybank.com/nxtgen",
  corridorNote:
    "Open Old Glory Bank’s NxtGen program page · bank information only",
  law: "bank door · Pulse-friendly · crypto platform ~2027 · deep-link · no desk quote",
  claimGrade: "guessed",
  fees: { spreadBps: 0, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-oldglory",
  shelfGroup: "buy",
  shelfSubgroup: "fiat",
  corridor: "pulse-native",
};

export const ENTRY_KRAKEN: EntryDef = {
  moduleId: "entry-kraken",
  venueId: "kraken",
  shelfLabel: "Kraken",
  venueLabel: "Kraken",
  origin: "https://www.kraken.com",
  corridorNote: "CEX · fiat → ETH · then Omni → Pulse",
  law: "CEX door · fee pack manual · deep-link · typical path ETH → official bridge",
  claimGrade: "guessed",
  fees: { spreadBps: 40, fixedUsd: 0, withdrawalUsd: 10 },
  hopId: "hop-entry-kraken",
  shelfGroup: "buy",
  shelfSubgroup: "cex",
  corridor: "cex-evm",
};

/** Card path planning default — bank/iDEAL lower; re-quote at checkout (ramps-INDEX). */
export const ENTRY_RAMPNOW: EntryDef = {
  moduleId: "entry-rampnow",
  venueId: "rampnow",
  shelfLabel: "RampNow",
  venueLabel: "RampNow",
  origin: "https://rampnow.io",
  corridorNote: "Fiat card/bank → PLS · ~3.9%+€0.40 card · regional limits",
  law: "fiat on-ramp · deep-link · manual fee pack · partner quote API key+HMAC only",
  claimGrade: "inferred",
  fees: { spreadBps: 390, fixedUsd: 0.44, withdrawalUsd: 0 },
  hopId: "hop-entry-rampnow",
  shelfGroup: "buy",
  shelfSubgroup: "fiat",
};

export const ENTRY_CHANGENOW: EntryDef = {
  moduleId: "entry-changenow",
  venueId: "changenow",
  shelfLabel: "ChangeNOW",
  venueLabel: "ChangeNOW",
  origin: "https://changenow.io/currencies/pulse",
  corridorNote: "BTC/ETH → PLS · vip-api v3 estimate · fee in rate",
  law: "vip-api.changenow.io estimate · quote stamp · open site · no broadcast",
  claimGrade: "verified",
  fees: { spreadBps: 75, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-changenow",
  shelfGroup: "buy",
  shelfSubgroup: "swap",
};

export const ENTRY_SIMPLESWAP: EntryDef = {
  moduleId: "entry-simpleswap",
  venueId: "simpleswap",
  shelfLabel: "SimpleSwap",
  venueLabel: "SimpleSwap",
  origin: "https://simpleswap.io",
  corridorNote:
    "Instant swap-in · ~0.4–1% · v3 API needs partner x-api-key — door only",
  law: "simpleswap.io door · api.simpleswap.io v3 key-required · fee pack manual",
  claimGrade: "guessed",
  fees: { spreadBps: 70, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-simpleswap",
  shelfGroup: "buy",
  shelfSubgroup: "swap",
};

export const ENTRY_RUBIC: EntryDef = {
  moduleId: "entry-rubic",
  venueId: "rubic",
  shelfLabel: "Rubic",
  venueLabel: "Rubic",
  origin: "https://app.rubic.exchange",
  corridorNote: "Multi-chain aggregator · live quoteBest · Pulse inbound",
  law: "api-v2.rubic.exchange quoteBest · fee stamp · open site · no broadcast",
  claimGrade: "verified",
  fees: { spreadBps: 50, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-rubic",
  shelfGroup: "buy",
  shelfSubgroup: "swap",
};

export const ENTRY_PULSESWAP: EntryDef = {
  moduleId: "entry-pulseswap",
  venueId: "pulseswap-bridge",
  shelfLabel: "PulseSwap",
  venueLabel: "PulseSwap",
  origin: "https://pulseswap.fi/bridge",
  corridorNote: "Hyperlane hUSDC · 1:1 mint · IGP gas on top (no % bridge fee)",
  law: "Hyperlane hUSDC warp · IGP quote via eth warp read · deep-link · not official USDC",
  claimGrade: "verified",
  fees: { spreadBps: 0, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-pulseswap",
  hopRole: "bridge",
  shelfGroup: "bridge",
  shelfSubgroup: "bridge",
};

export const ENTRY_TOKENSEXPRESS: EntryDef = {
  moduleId: "entry-tokensexpress",
  venueId: "tokensexpress",
  shelfLabel: "TokensExpress",
  venueLabel: "TokensExpress",
  origin: "https://tokensex.link",
  corridorNote:
    "tokensex.link **403 from desk** (no alternate front) · ETH path uses official bridge contracts when reachable",
  law: "blocked door from this PC · deep-link only if host allows · manual fee pack",
  claimGrade: "guessed",
  fees: { spreadBps: 30, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-tokensexpress",
  hopRole: "bridge",
  shelfGroup: "bridge",
  shelfSubgroup: "bridge",
};

export const ENTRY_GIBS: EntryDef = {
  moduleId: "entry-gibs",
  venueId: "gibs",
  shelfLabel: "Gibs Finance",
  venueLabel: "Gibs",
  origin: "https://gibs.finance/",
  corridorNote: "Open Gibs Finance for an ETH or BSC bridge quote · desk fees are manual",
  law: "gibs.finance door · fee pack manual · open site · no desk broadcast",
  claimGrade: "verified",
  fees: { spreadBps: 30, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-gibs",
  hopRole: "bridge",
  shelfGroup: "bridge",
  shelfSubgroup: "bridge",
};

export const ENTRY_PEER: EntryDef = {
  moduleId: "entry-peer",
  venueId: "peer",
  shelfLabel: "Peer",
  venueLabel: "Peer",
  origin: "https://peer.xyz",
  corridorNote:
    "≠ ProveX · P2P → USDC · taker ~2.95% most rails · ~4.95% Venmo/Zelle/Cash App · then Liberty/bridge",
  law: "peer.xyz door · ≠ ProveX · rail-dependent taker (2.95% default · 4.95% some US rails) · open site",
  claimGrade: "verified",
  /** Default face = most rails; Venmo/Zelle/Cash App bands are higher — see corridorNote. */
  fees: { spreadBps: 295, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-peer",
  shelfGroup: "buy",
  shelfSubgroup: "fiat",
};

export const ENTRY_PULSELN: EntryDef = {
  moduleId: "entry-pulseln",
  venueId: "pulseln",
  shelfLabel: "PulseLN",
  venueLabel: "PulseLN",
  origin: "https://pulseln.com/",
  corridorNote: "Lightning/BTC-shaped → Pulse · ~0–2%",
  law: "pulseln.com door · fee pack · open site · no public quote API yet",
  claimGrade: "inferred",
  fees: { spreadBps: 100, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-pulseln",
  hopRole: "bridge",
  shelfGroup: "buy",
  shelfSubgroup: "swap",
};

export const ENTRY_UMBRA: EntryDef = {
  moduleId: "entry-umbra",
  venueId: "umbra",
  shelfLabel: "Umbra RH↔Pulse",
  venueLabel: "Umbra",
  origin: "https://bridge.umbra.finance/",
  corridorNote: "RH↔Pulse · Relay→Base→Liberty · native ~1% verify reserves",
  law: "umbra bridge door · high trust-surface · fee pack · open site",
  claimGrade: "guessed",
  fees: { spreadBps: 100, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-umbra",
  hopRole: "bridge",
  shelfGroup: "bridge",
  shelfSubgroup: "bridge",
};

export const ENTRY_PULSEGATE: EntryDef = {
  moduleId: "entry-pulsegate",
  venueId: "pulsegate",
  shelfLabel: "Pulse Gate",
  venueLabel: "Pulse Gate",
  origin:
    "https://docs.pulsewallet.co/resources/faq/new-to-pulsechain-start-here",
  corridorNote: "Pulse Wallet in-app · unverified · not average-user capital",
  law: "Pulse Gate door · unverified · app-gated · fee pack guessed · deep-link docs",
  claimGrade: "guessed",
  fees: { spreadBps: 50, fixedUsd: 0, withdrawalUsd: 0 },
  hopId: "hop-entry-pulsegate",
  hopRole: "bridge",
  shelfGroup: "bridge",
  shelfSubgroup: "bridge",
};

export const NEW_ENTRY_DOORS: readonly EntryDef[] = [
  ENTRY_OLD_GLORY,
  ENTRY_RAMPNOW,
  ENTRY_CHANGENOW,
  ENTRY_SIMPLESWAP,
  ENTRY_RUBIC,
  ENTRY_PULSESWAP,
  ENTRY_TOKENSEXPRESS,
  ENTRY_GIBS,
  ENTRY_PEER,
  ENTRY_PULSELN,
  ENTRY_UMBRA,
  ENTRY_PULSEGATE,
];

export const ENTRY_DOORS: readonly EntryDef[] = [
  ENTRY_LIBERTY,
  ENTRY_0XCOAST,
  ENTRY_OLD_GLORY,
  ENTRY_KRAKEN,
  ...NEW_ENTRY_DOORS.filter((d) => d.moduleId !== ENTRY_OLD_GLORY.moduleId),
];

/** Pulse-native doors — skip ETH/Omni; wire to Pulse RPC / PulseX. */
export const PULSE_NATIVE_ENTRY_IDS: readonly string[] = ENTRY_DOORS.filter(
  (e) => e.corridor === "pulse-native",
).map((e) => e.moduleId);

/** CEX doors that withdraw to EVM then Omni → Pulse. */
export const CEX_EVM_ENTRY_IDS: readonly string[] = [
  "onramp-coinbase",
  ENTRY_KRAKEN.moduleId,
];

export const ENTRY_DEFS = ENTRY_DOORS;

export const ENTRY_MODULE_IDS: readonly string[] = ENTRY_DOORS.map(
  (e) => e.moduleId,
);

export function entryDefByModuleId(id: string): EntryDef | undefined {
  return ENTRY_DOORS.find((e) => e.moduleId === id);
}

function stampClaimGrade(
  hop: OnrampNodeData["feeHop"],
  grade: string | undefined,
): OnrampNodeData["feeHop"] {
  if (!grade) return hop;
  const legs = hop.legs.map((leg, i) =>
    i === 0
      ? {
          ...leg,
          note: `${leg.note ?? ""} · claim_grade: ${grade}`.replace(/^ · /, ""),
        }
      : leg,
  );
  return { ...hop, legs };
}

export function defaultEntryNodeData(def: EntryDef): OnrampNodeData {
  const feeHop = buildOnrampFeeHop(
    def.venueLabel,
    def.fees,
    def.hopId,
    def.hopRole ?? "onramp",
  );
  return {
    label: def.shelfLabel,
    law: def.law ?? ENTRY_DOOR_MODULE.law,
    venueId: def.venueId,
    venueLabel: def.venueLabel,
    origin: def.origin,
    feeHop: stampClaimGrade(feeHop, def.claimGrade),
  };
}

/** WAVE-500 #95 — each entry door must own a distinct Fee Map hop id. */
function assertUniqueEntryHopIds(defs: readonly EntryDef[]): void {
  const seen = new Set<string>();
  for (const def of defs) {
    if (seen.has(def.hopId)) {
      throw new Error(`duplicate entry hopId: ${def.hopId}`);
    }
    seen.add(def.hopId);
  }
}

assertUniqueEntryHopIds(ENTRY_DOORS);

/** Atlas/capital catalog status — keep `ecosystemCatalogEntry` in sync (smoke-entry-catalog). */
export function entryEcoStatus(
  def: EntryDef,
): "confirmed" | "reported" | "unverified" {
  if (def.moduleId === ENTRY_PULSEGATE.moduleId) return "unverified";
  if (def.claimGrade === "verified") return "confirmed";
  return "reported";
}
