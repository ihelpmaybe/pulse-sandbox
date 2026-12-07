import { validateWalkPack, type WalkPackV1 } from "../modules/walkPack";

const SESSION_KEY = "pulse-sandbox:pending-walk-expand";

export function stashWalkForDeskExpand(pack: WalkPackV1): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(pack));
  } catch {
    /* quota / private mode */
  }
}

/** One-shot read — clears the stash after return. */
export function takeWalkDeskExpand(): WalkPackV1 | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(SESSION_KEY);
    return validateWalkPack(JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}