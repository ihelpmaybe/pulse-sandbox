/** Persist which EIP-6963 injector was chosen so reload can rebind preferred. */

const RDNS_KEY = "pulse-desk-inject-rdns";

export function rememberInjectRdns(rdns: string | null): void {
  try {
    if (!rdns) sessionStorage.removeItem(RDNS_KEY);
    else sessionStorage.setItem(RDNS_KEY, rdns);
  } catch {
    /* ignore */
  }
}

export function readInjectRdns(): string | null {
  try {
    return sessionStorage.getItem(RDNS_KEY)?.trim() || null;
  } catch {
    return null;
  }
}
