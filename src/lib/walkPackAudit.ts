/**
 * Spot-check walk pack data vs live desk reads (D3) — warn until RPC wired.
 */
import type { WalkPackV1 } from "../modules/walkPack";

export type WalkPackAuditResult = {
  status: "pass" | "warn" | "fail";
  notes: string;
};

export function auditWalkPackViewOnly(pack: WalkPackV1): WalkPackAuditResult {
  if (pack.audit?.status === "fail") {
    return { status: "fail", notes: pack.audit.notes ?? "Pack marked fail." };
  }
  if (pack.data?.bag) {
    return {
      status: "warn",
      notes:
        "Bag snapshot present — live RPC spot-check not run (view-only import OK).",
    };
  }
  return {
    status: "warn",
    notes: "View-only pack. Publisher identity has not been verified.",
  };
}
