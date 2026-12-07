/**
 * Curated eco-doors that also appear on the Modules shelf (not Atlas-only).
 */
import type { ShelfGroup, ShelfSubgroup } from "./shelf";

export type ShelfProductDoor = {
  /** EcosystemItem.id — node id becomes eco-${catalogId}. */
  catalogId: string;
  group: ShelfGroup;
  subgroup: ShelfSubgroup;
  notes: string;
};

/** Existing atlas rows + ECOSYSTEM_CATALOG_SHELF — pin face on the rail. */
export const SHELF_PRODUCT_DOORS: readonly ShelfProductDoor[] = [
  {
    catalogId: "dex-9inch",
    group: "trade",
    subgroup: "dex",
    notes: "Pulse DEX · door",
  },
  {
    catalogId: "dex-switchx",
    group: "trade",
    subgroup: "agg",
    notes: "SwitchX agg · door",
  },
  {
    catalogId: "dex-switch",
    group: "trade",
    subgroup: "agg",
    notes: "Switch.win · door",
  },
  {
    catalogId: "agg-squirrel",
    group: "trade",
    subgroup: "agg",
    notes: "SquirrelSwap · door",
  },
  {
    catalogId: "watch-hsi",
    group: "earn",
    subgroup: "stake",
    notes: "HSI Watch · external HSI portfolio and auction board",
  },
  {
    catalogId: "earn-icosa",
    group: "earn",
    subgroup: "stake",
    notes: "Icosa · site door · live module hex-icosa on shelf",
  },
  {
    catalogId: "earn-hedron",
    group: "earn",
    subgroup: "stake",
    notes: "Hedron · site door · live module hex-hedron on shelf",
  },
  {
    catalogId: "earn-actuator",
    group: "earn",
    subgroup: "stake",
    notes: "Actuator · HTT door",
  },
  {
    catalogId: "earn-vouch",
    group: "earn",
    subgroup: "lst",
    notes: "Vouch · PLS LST door",
  },
  {
    catalogId: "earn-vault369",
    group: "earn",
    subgroup: "lend",
    notes: "Vault369 · CDP door",
  },
  {
    catalogId: "earn-incprinter",
    group: "earn",
    subgroup: "lend",
    notes: "INC Printer · CDP door",
  },
  {
    catalogId: "earn-impls",
    group: "earn",
    subgroup: "yield",
    notes: "IMPLS · yield door",
  },
  {
    catalogId: "wallet-internetmoney",
    group: "wallet",
    subgroup: "soft",
    notes: "Internet Money · soft wallet door",
  },
  {
    catalogId: "plan-pns",
    group: "plan",
    subgroup: "names",
    notes: "Pulse Domains / PNS",
  },
  {
    catalogId: "plan-pulsestats",
    group: "plan",
    subgroup: "bag",
    notes: "PulseStats · bag/stats door",
  },
  {
    catalogId: "plan-369guard",
    group: "plan",
    subgroup: "safety",
    notes: "369 Guard · risk door",
  },
  {
    catalogId: "plan-openpulse",
    group: "plan",
    subgroup: "safety",
    notes: "OpenPulsechain · safety HQ",
  },
  {
    catalogId: "plan-hexbonds",
    group: "plan",
    subgroup: "hextools",
    notes: "HexBonds · analytics",
  },
  {
    catalogId: "plan-hexcalc",
    group: "plan",
    subgroup: "hextools",
    notes: "HexCalc · analytics",
  },
  {
    catalogId: "plan-lookintohex",
    group: "plan",
    subgroup: "hextools",
    notes: "LookIntoHex · analytics",
  },
  {
    catalogId: "plan-369scanner",
    group: "plan",
    subgroup: "hextools",
    notes: "369 Scanner · analytics",
  },
  {
    catalogId: "scan-lightbeam",
    group: "plan",
    subgroup: "scan",
    notes: "Lightbeam explorer",
  },
  {
    catalogId: "scan-fusion",
    group: "plan",
    subgroup: "scan",
    notes: "PulseFusion Scan",
  },
  {
    catalogId: "plan-nexus",
    group: "plan",
    subgroup: "reference",
    notes: "PulseChain Nexus directory",
  },
  {
    catalogId: "plan-lpranger",
    group: "trade",
    subgroup: "lp",
    notes: "LP Ranger · tool door",
  },
];
