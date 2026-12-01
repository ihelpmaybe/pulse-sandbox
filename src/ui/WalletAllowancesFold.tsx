/**
 * Wallet Watch fold — same Revoke panel as the shelf card.
 */
import type { Address } from "viem";
import { RevokePanel } from "./RevokePanel";

export function WalletAllowancesFold({ watchAddress }: { watchAddress: Address }) {
  return <RevokePanel owner={watchAddress} />;
}
