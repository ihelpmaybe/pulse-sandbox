import type { AddressSource } from "../desk/DeskContext";

/** CSV + face chip: Lab · Connect device · override · desk */
export function walletWatchSourceChip(
  overrideActive: boolean,
  addressSource: AddressSource,
): string {
  if (overrideActive) return "override";
  if (addressSource === "lab") return "Lab";
  if (addressSource === "trezor") return "Trezor";
  if (addressSource === "injected") return "Browser";
  return "desk";
}