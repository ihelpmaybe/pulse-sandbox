/** hours-086 — watch override survives refresh; does not jump back to desk */

export const WW_OVERRIDE_SS_KEY = "desk:wallet-watch:override";

export function readOverrideSession(nodeId: string): string | null {
  try {
    const raw = sessionStorage.getItem(`${WW_OVERRIDE_SS_KEY}:${nodeId}`);
    if (raw == null) return null;
    return raw;
  } catch {
    return null;
  }
}

export function writeOverrideSession(nodeId: string, override: string): void {
  try {
    const key = `${WW_OVERRIDE_SS_KEY}:${nodeId}`;
    if (!override.trim()) {
      sessionStorage.removeItem(key);
      return;
    }
    sessionStorage.setItem(key, override);
  } catch {
    /* ignore */
  }
}
