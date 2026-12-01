import type { AddressSource } from "../desk/DeskContext";

/** Compact face label for clear-sign chrome. */
export function signerSourceLabel(
  source: AddressSource | string | null | undefined,
): string {
  if (source === "lab") return "Practice (demo)";
  if (source === "injected") return "Browser wallet";
  if (source === "trezor") return "Trezor (Connect)";
  return "No signer";
}

export function signerIsDeviceish(
  source: AddressSource | string | null | undefined,
): boolean {
  return source === "trezor" || source === "injected";
}
