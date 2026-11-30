/**
 * Pulse Perch — light product reference on this desk.
 * Suite / Connect live on Trezor Suite + Trezor Wallet tiles — not here.
 */

export const PULSE_PERCH = {
  id: "pulse-perch",
  type: "perch" as const,
  label: "Pulse Perch",
  role: "product reference",
  /** Standalone Perch app (optional open). Not the Suite door. */
  origin: "http://127.0.0.1:5174",
  /** Perch reads `address` query when opening from this desk. */
  deskAddressQuery: "address",
  /** No documented rpc query on Perch — do not invent `?rpc=`. */
  deskRpcQuery: null,
  repoHint: "pulse-trezor-org/pulse-trezor",
  law: "Suite on Sandbox · Perch is a peer product",
} as const;
