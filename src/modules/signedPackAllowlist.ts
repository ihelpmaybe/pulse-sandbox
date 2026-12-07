/**
 * Future signed module / walk packs — allowlist only; verification not wired yet.
 * Unsigned imports still pass WALK_KIND_ALLOWLIST + validateWalkPack.
 */
import type { WalkPackV1 } from "./walkPack";

export type WalkPackTrustLevel = "unsigned" | "first-party" | "unknown-signer";

export type WalkPackTrust = {
  level: WalkPackTrustLevel;
  detail: string;
};

/** Desk-trusted pack signers (optional `provenance.signer` on future signed packs). */
export const MODULE_PACK_SIGNER_ALLOWLIST: readonly string[] = [
  "pulse-sandbox@localhost",
  "ihelpmaybe-desk",
] as const;

const SIGNER_SET = new Set(MODULE_PACK_SIGNER_ALLOWLIST);

type ProvenanceWithSigner = WalkPackV1["provenance"] & {
  signer?: string;
  signature?: string;
};

export function walkPackTrust(pack: WalkPackV1): WalkPackTrust {
  const prov = pack.provenance as ProvenanceWithSigner;
  const signer = prov.signer?.trim();
  const hasSig = Boolean(prov.signature?.trim());
  if (!signer && !hasSig) {
    return {
      level: "unsigned",
      detail:
        "Unsigned pack — step-kind allowlist and checksum still apply; packs never grant signing.",
    };
  }
  if (signer && SIGNER_SET.has(signer)) {
    return {
      level: "first-party",
      detail: `Signer “${signer}” is on the desk allowlist (cryptographic verify is optional-later).`,
    };
  }
  return {
    level: "unknown-signer",
    detail:
      "Signer not on the desk allowlist — treat as community / unverified until audited.",
  };
}