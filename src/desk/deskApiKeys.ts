/**
 * User-supplied API keys — local session only, same UI for every paste.
 * Never sent by the desk shell; partner modules read what the user pasted.
 */

const SS_KEY = "pulse-sandbox:desk-api-keys:v1";

export type DeskApiKeySlot = {
  id: string;
  label: string;
  /** Empty = not set. */
  value: string;
};

export const DESK_API_KEY_SLOTS: readonly Omit<DeskApiKeySlot, "value">[] = [
  { id: "changenow", label: "ChangeNOW (optional)" },
  { id: "simpleswap", label: "SimpleSwap partner (optional)" },
  { id: "rampnow", label: "RampNow partner (optional)" },
] as const;

export function readDeskApiKeys(): DeskApiKeySlot[] {
  let saved: Record<string, string> = {};
  try {
    const raw = sessionStorage.getItem(SS_KEY);
    if (raw) saved = JSON.parse(raw) as Record<string, string>;
  } catch {
    saved = {};
  }
  return DESK_API_KEY_SLOTS.map((slot) => ({
    ...slot,
    value: typeof saved[slot.id] === "string" ? saved[slot.id]! : "",
  }));
}

export function writeDeskApiKey(id: string, value: string): DeskApiKeySlot[] {
  const next = Object.fromEntries(
    readDeskApiKeys().map((slot) => [slot.id, slot.id === id ? value : slot.value]),
  );
  try {
    sessionStorage.setItem(SS_KEY, JSON.stringify(next));
  } catch {
    /* private mode — still return in-memory shape */
  }
  return readDeskApiKeys();
}

export function clearDeskApiKeys(): DeskApiKeySlot[] {
  try {
    sessionStorage.removeItem(SS_KEY);
  } catch {
    /* ignore */
  }
  return readDeskApiKeys();
}
