/**
 * Tail of MODULE_REGISTRY — entry doors + late tools/wallets.
 * Keeps registryShelf.ts under hygiene LOC warn.
 */
import { makeEntryDoorNode } from "../EntryDoorNode";
import { makeProveXNode } from "../ProveXNode";
import { makeNftNode } from "../NftNode";
import { makeTrezorSuiteNode } from "../TrezorSuiteNode";
import { makeTrezorWalletNode } from "../TrezorWalletNode";
import { makeHwPeerNode } from "../HwPeerNode";
import { makeEcosystemAtlasNode } from "../EcosystemAtlasNode";
import { NEW_ENTRY_DOORS } from "./entries";
import { ECOSYSTEM_ATLAS_MODULE } from "./ecoDoor";
import { HW_PEERS } from "./hwPeers";
import type { ModuleDef } from "./registryTypes";

export const MODULE_REGISTRY_EXTRAS: ModuleDef[] = [
  ...NEW_ENTRY_DOORS.map((def) => ({
    id: def.moduleId,
    kind: "entry-door" as const,
    label: def.shelfLabel,
    locked: false,
    canSign: false,
    group: def.shelfGroup,
    subgroup: def.shelfSubgroup,
    notes: `entry · ${def.corridorNote}`,
    make: (p: { x: number; y: number }) => makeEntryDoorNode(def, p),
  })),
  {
    id: ECOSYSTEM_ATLAS_MODULE.id,
    kind: "ecosystem-atlas",
    label: ECOSYSTEM_ATLAS_MODULE.label,
    locked: false,
    canSign: false,
    group: "tools",
    subgroup: "reference",
    notes: "full Pulse map · fees · status · add doors",
    make: (p) => makeEcosystemAtlasNode(p),
  },
  {
    id: "bridge-provex",
    kind: "provex",
    label: "ProveX",
    locked: false,
    canSign: false,
    group: "bridges",
    subgroup: "fiat",
    notes:
      "P2P rails → Pulse USDC · 2% · Zelle/Venmo/Cash App/Revolut/Wise/Monzo/Mercado · ≠ Peer",
    make: (p) => makeProveXNode(p),
  },
  {
    id: "pulse-nft",
    kind: "nft",
    label: "NFT",
    locked: false,
    canSign: true,
    group: "tools",
    subgroup: "reference",
    notes: "Mintra door + DirectListings clear-sign fold · hextoys door",
    make: (p) => makeNftNode(p),
  },
  {
    id: "trezor-suite",
    kind: "trezor-suite",
    label: "Trezor Suite",
    locked: false,
    canSign: false,
    group: "wallets",
    subgroup: "wallet",
    notes: "Connect host",
    make: (p) => makeTrezorSuiteNode(p),
  },
  {
    id: "trezor-wallet",
    kind: "trezor-wallet",
    label: "Trezor Wallet",
    locked: false,
    canSign: true,
    group: "wallets",
    subgroup: "wallet",
    notes: "device · pulls Suite (Connect host)",
    requires: ["trezor-suite"],
    make: (p) => makeTrezorWalletNode(p),
  },
  ...HW_PEERS.map((peer) => ({
    id: peer.moduleId,
    kind: "hw-peer" as const,
    label: peer.label,
    locked: false,
    canSign: peer.attach === "inject",
    group: "wallets" as const,
    subgroup: "wallet" as const,
    notes: peer.notes,
    make: (p: { x: number; y: number }) => makeHwPeerNode(peer, p),
  })),
];
