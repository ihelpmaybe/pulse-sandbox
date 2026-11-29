/** Trezor stack — Suite (desktop) and Wallet (device) are separate modules. */

export const TREZOR_SUITE = {
  id: "trezor-suite",
  type: "trezor-suite" as const,
  label: "Trezor Suite",
  role: "Connect host",
  /** Perch Connect 10 → Suite Desktop connect-ws */
  endpoint: "127.0.0.1:21335/connect-ws",
  package: "@trezor/connect-web",
} as const;

export const TREZOR_WALLET = {
  id: "trezor-wallet",
  type: "trezor-wallet" as const,
  label: "Trezor Wallet",
  role: "hardware device",
  vendor: "SatoshiLabs",
  law: "keys stay on device · no soft seed",
  signingSpine: "Perch → Connect → Suite → device",
} as const;
