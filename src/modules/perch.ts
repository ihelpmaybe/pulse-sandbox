/** Pulse Perch — first-party custody / clear-sign app (wrap, don’t rebuild). */

export const PULSE_PERCH = {
  id: "pulse-perch",
  type: "perch" as const,
  label: "Pulse Perch",
  role: "wallet app · clear-sign",
  /** Local Vite desk — same as Perch `vite.config` */
  origin: "http://127.0.0.1:5174",
  /** Perch reads `address` query when opening from this desk. */
  deskAddressQuery: "address",
  /** No documented rpc query on Perch — do not invent `?rpc=`. */
  deskRpcQuery: null,
  repoHint: "pulse-trezor-org/pulse-trezor",
  law: "HW-only · Connect → Suite → device",
} as const;
