/**
 * Wallet→wallet map hop.
 * From = Trezor (signer).
 * To = destination address — EOA by default; contract/vault adds context.
 */

export type TrezorHopRole = "from" | "to";

/** What the receive 0x is — vault/contract needs more than a plain transfer. */
export type ReceiveDestKind = "eoa" | "contract" | "vault";

export const TREZOR_FROM_ID = "trezor-from" as const;
export const TREZOR_TO_ID = "trezor-to" as const;

export const TREZOR_FROM_MODULE = {
  id: TREZOR_FROM_ID,
  type: "trezor-hop" as const,
  label: "Trezor",
  role: "from" as TrezorHopRole,
  law: "sending device · Connect address · then Send",
} as const;

export const TREZOR_TO_MODULE = {
  id: TREZOR_TO_ID,
  type: "trezor-hop" as const,
  label: "Receive",
  role: "to" as TrezorHopRole,
  law: "destination 0x · EOA default · mark vault/contract when needed",
} as const;

export const RECEIVE_DEST_KIND_LABEL: Record<ReceiveDestKind, string> = {
  eoa: "EOA",
  contract: "Contract",
  vault: "Vault",
};

export type TrezorHopNodeData = {
  label: string;
  law: string;
  role: TrezorHopRole;
  address: string;
  note: string;
  /** Receive only — what this 0x is */
  destKind?: ReceiveDestKind;
  /** Receive only — vault/contract context (name, deposit note, …) */
  contextNote?: string;
  /** From only — device face */
  deviceName: string;
  colorId: "black" | "white" | "green" | "yellow" | "orange" | "slate";
};

export function defaultTrezorHopNodeData(
  role: TrezorHopRole,
): TrezorHopNodeData {
  const mod = role === "from" ? TREZOR_FROM_MODULE : TREZOR_TO_MODULE;
  return {
    label: mod.label,
    law: mod.law,
    role,
    address: "",
    note: "",
    destKind: role === "to" ? "eoa" : undefined,
    contextNote: "",
    deviceName: role === "from" ? "My Trezor" : "",
    colorId: "black",
  };
}

export function receiveNeedsExtraContext(kind: ReceiveDestKind | undefined): boolean {
  return kind === "contract" || kind === "vault";
}
