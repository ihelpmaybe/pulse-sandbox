/** One-time migration: drop legacy saved pile so desk can open empty. */
export const BLANK_START_KEY = "pulse-sandbox-blank-start-v3";

export const DESK_STORAGE_KEY = "pulse-sandbox-desk";

export function takeBlankStart(): boolean {
  try {
    if (localStorage.getItem(BLANK_START_KEY) === "1") return false;
    localStorage.setItem(BLANK_START_KEY, "1");
    localStorage.removeItem(DESK_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}