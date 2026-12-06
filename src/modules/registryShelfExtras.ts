/**
 * Tail of MODULE_REGISTRY — entry doors + shelf product doors + late tools/wallets.
 * Keeps registryShelf.ts under hygiene LOC warn.
 */
import { makeEntryDoorNode } from "../EntryDoorNode";
import { makeProveXNode } from "../ProveXNode";
import { makeNftNode } from "../NftNode";
import { makeTrezorSuiteNode } from "../TrezorSuiteNode";
import { makeTrezorWalletNode } from "../TrezorWalletNode";
import { makeHwPeerNode } from "../HwPeerNode";
import { makeEcosystemAtlasNode } from "../EcosystemAtlasNode";
import { makeEcoDoorNode } from "../EcoDoorNode";
import { NEW_ENTRY_DOORS } from "./entries";
import { ECOSYSTEM_ATLAS_MODULE } from "./ecoDoor";
import { ecoById } from "./ecosystemCatalog";
import { HW_PEERS } from "./hwPeers";
import { SHELF_PRODUCT_DOORS } from "./shelfProductDoors";
import type { ShelfModuleRow } from "./registryTypes";

export const MODULE_REGISTRY_EXTRAS: ShelfModuleRow[] = [
  ...NEW_ENTRY_DOORS.map((def) => ({
    id: def.moduleId,
    moduleVersion: "1",
    killIf: ecoById(def.moduleId)?.killIf,
    kind: "entry-door" as const,
    label: def.shelfLabel,
    locked: false,
    canSign: false,
    group: def.shelfGroup,
    subgroup: def.shelfSubgroup,
    notes: `entry · ${def.corridorNote}`,
    make: (p: { x: number; y: number }) => makeEntryDoorNode(def, p),
  })),
  ...SHELF_PRODUCT_DOORS.map((door) => {
    const item = ecoById(door.catalogId);
    return {
      id: `eco-${door.catalogId}`,
      kind: "eco-door" as const,
      label: item?.label ?? door.catalogId,
      atlasStatus: item?.status ?? "unverified",
      killIf: item?.killIf,
      shelfHide: !item || item.status === "dead",
      locked: false,
      canSign: false,
      group: door.group,
      subgroup: door.subgroup,
      notes: item?.url ? `${door.notes} · opens ${new URL(item.url).hostname}` : door.notes,
      make: (p: { x: number; y: number }) => makeEcoDoorNode(door.catalogId, p),
    };
  }),
  {
    id: ECOSYSTEM_ATLAS_MODULE.id,
    kind: "ecosystem-atlas",
    label: ECOSYSTEM_ATLAS_MODULE.label,
    locked: false,
    canSign: false,
    group: "plan",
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
    group: "buy",
    subgroup: "p2p",
    notes:
      "Read the buyer protocol fee on chain · open ProveX for P2P offers and payment rails",
    make: (p) => makeProveXNode(p),
  },
  {
    id: "pulse-nft",
    kind: "nft",
    label: "NFT",
    locked: false,
    canSign: true,
    group: "plan",
    subgroup: "reference",
    notes: "Mintra listing transactions with clear-sign preview · Hex-Toys opens externally",
    make: (p) => makeNftNode(p),
  },
  {
    id: "trezor-suite",
    kind: "trezor-suite",
    label: "Trezor Suite",
    locked: false,
    canSign: false,
    group: "wallet",
    subgroup: "device",
    notes: "Connect host · desk wire (not Perch)",
    make: (p) => makeTrezorSuiteNode(p),
  },
  {
    id: "trezor-wallet",
    kind: "trezor-wallet",
    label: "Trezor Wallet",
    locked: false,
    canSign: true,
    group: "wallet",
    subgroup: "device",
    notes: "device · Connect → Suite → address on this desk",
    requires: ["trezor-suite"],
    make: (p) => makeTrezorWalletNode(p),
  },
  ...HW_PEERS.map((peer): ShelfModuleRow => ({
    id: peer.moduleId,
    kind: "hw-peer",
    label: peer.label,
    locked: false,
    canSign: false,
    group: "wallet",
    subgroup: peer.id === "zkx" ? "soft" : "other",
    notes: peer.notes,
    make: (p) => makeHwPeerNode(peer, p),
  })),
];
