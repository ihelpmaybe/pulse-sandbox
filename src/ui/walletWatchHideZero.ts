export const WW_HIDE_ZERO_SS_KEY = "desk:wallet-watch:hide-zero";

export function readHideZeroSession(): boolean | null {
  try {
    const v = sessionStorage.getItem(WW_HIDE_ZERO_SS_KEY);
    if (v === "1") return true;
    if (v === "0") return false;
  } catch {
    /* ignore */
  }
  return null;
}

export function writeHideZeroSession(hide: boolean): void {
  try {
    sessionStorage.setItem(WW_HIDE_ZERO_SS_KEY, hide ? "1" : "0");
  } catch {
    /* ignore */
  }
}