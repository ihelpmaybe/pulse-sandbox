/** Revoke card — known-spender clears on the desk. Full history is a link. */

export const REVOKE_ID = "wallet-revoke" as const;

export const REVOKE_CASH_ORIGIN = "https://revoke.cash" as const;
export const PULSE_REVOKE_ORIGIN = "https://pulserevoke.com" as const;

export const REVOKE_MODULE = {
  id: REVOKE_ID,
  type: "revoke" as const,
  label: "Revoke",
  law: "Clear PulseX and 9mm allowances here. Full history stays on the two boards.",
} as const;

export type RevokeNodeData = {
  label: string;
  law: string;
  /** Empty = follow the desk signer. */
  overrideAddress: string;
};

export function defaultRevokeNodeData(): RevokeNodeData {
  return {
    label: REVOKE_MODULE.label,
    law: REVOKE_MODULE.law,
    overrideAddress: "",
  };
}

/** revoke.cash already supports chain 369 via this query. */
export function revokeCashHref(address: string): string {
  return `${REVOKE_CASH_ORIGIN}/address/${address}?chainId=369`;
}

/** pulserevoke scanner. It has no address deep link; the app page is the board. */
export function pulseRevokeHref(): string {
  return `${PULSE_REVOKE_ORIGIN}/app`;
}
