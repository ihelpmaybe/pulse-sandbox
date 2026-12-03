/**
 * Multi-wallet peers for Pulse Sandbox — deep-link / companion doors.
 * In-desk sign wires: Trezor Connect · EIP-1193 inject · Lab Anvil.
 * Ledger Speculos / Coldcard HWI = lab follow-ons (don't-pretend), not soft HD costumes.
 */

export type HwPeerId =
  | "ledger"
  | "coldcard"
  | "keystone"
  | "onekey"
  | "bitbox"
  | "gridplus"
  | "zkx";

export type HwPeerDef = {
  id: HwPeerId;
  moduleId: string;
  label: string;
  origin: string;
  law: string;
  notes: string;
  /** How Sandbox talks to it today */
  attach: "inject" | "deep-link" | "airgap" | "trezor-connect";
};

export const HW_PEERS: HwPeerDef[] = [
  {
    id: "ledger",
    moduleId: "hw-ledger",
    label: "Ledger",
    origin: "https://www.ledger.com/ledger-live",
    law: "Ledger Live / browser inject · lab Speculos optional later (never soft HD)",
    notes: "Ledger Live or browser inject · Speculos optional don't-pretend lab",
    attach: "inject",
  },
  {
    id: "coldcard",
    moduleId: "hw-coldcard",
    label: "Coldcard",
    origin: "https://coldcard.com",
    law: "Bitcoin hardware wallet · partially signed Bitcoin transactions (PSBT)",
    notes: "Open Coldcard for its Bitcoin wallet and companion instructions",
    attach: "airgap",
  },
  {
    id: "keystone",
    moduleId: "hw-keystone",
    label: "Keystone",
    origin: "https://keyst.one",
    law: "airgap companion · desk can show receive QR for CEX→device",
    notes: "Deep-link · receive QR lives on signer bar (desktop desk)",
    attach: "airgap",
  },
  {
    id: "onekey",
    moduleId: "hw-onekey",
    label: "OneKey",
    origin: "https://onekey.so",
    law: "companion app / inject when present",
    notes: "Deep-link · inject if extension",
    attach: "inject",
  },
  {
    id: "bitbox",
    moduleId: "hw-bitbox",
    label: "BitBox",
    origin: "https://bitbox.swiss",
    law: "BitBoxApp companion · deep-link",
    notes: "Deep-link",
    attach: "deep-link",
  },
  {
    id: "gridplus",
    moduleId: "hw-gridplus",
    label: "GridPlus",
    origin: "https://gridplus.io",
    law: "Lattice companion · deep-link",
    notes: "Deep-link",
    attach: "deep-link",
  },
  {
    id: "zkx",
    moduleId: "hw-zkx",
    label: "ZKX (multi-HW)",
    origin: "https://zkxwallet.com",
    law: "public multi-HW attach door · unaudited · eyes open",
    notes: "Deep-link for Ledger/Keystone/OneKey holders",
    attach: "deep-link",
  },
];

export type HwPeerNodeData = {
  label: string;
  law: string;
  peerId: HwPeerId;
  origin: string;
  attach: HwPeerDef["attach"];
};

export function defaultHwPeerNodeData(peer: HwPeerDef): HwPeerNodeData {
  return {
    label: peer.label,
    law: peer.law,
    peerId: peer.id,
    origin: peer.origin,
    attach: peer.attach,
  };
}
