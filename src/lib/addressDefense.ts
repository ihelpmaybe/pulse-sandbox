/**
 * Address-poison / dust defense helpers — local heuristics, not an audit.
 *
 * Poison pattern: attacker makes an address that shares the same first+last
 * digits as a real dest, sends a tiny inbound transfer, then users copy the
 * wrong "recent" From when they send again.
 */
import { getAddress, isAddress } from "viem";

const TRUST_KEY = "pulse-sandbox-trusted-dest-v1";
const MAX_TRUSTED = 48;
/** Shared head+tail length for lookalike (common wallet UI truncates similarly). */
const EDGE = 4;

export type TrustedDest = {
  address: string;
  notedAt: number;
};

function isHexAddr(s: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(s.trim());
}

export function normalizeAddr(raw: string): string | null {
  const s = raw.trim();
  if (!isAddress(s, { strict: false })) return null;
  try {
    return getAddress(s).toLowerCase();
  } catch {
    return null;
  }
}

export function readTrustedDests(): TrustedDest[] {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(TRUST_KEY);
    if (!raw) return [];
    const j = JSON.parse(raw) as unknown;
    if (!Array.isArray(j)) return [];
    const out: TrustedDest[] = [];
    for (const row of j) {
      if (!row || typeof row !== "object") continue;
      const a = (row as TrustedDest).address;
      const t = (row as TrustedDest).notedAt;
      const n = typeof a === "string" ? normalizeAddr(a) : null;
      if (!n || typeof t !== "number") continue;
      out.push({ address: n, notedAt: t });
    }
    return out;
  } catch {
    return [];
  }
}

/** Remember a destination the user already clear-signed to (local only). */
export function rememberTrustedDest(raw: string): void {
  const n = normalizeAddr(raw);
  if (!n) return;
  try {
    if (typeof localStorage === "undefined") return;
    const now = Date.now();
    const rest = readTrustedDests().filter((x) => x.address !== n);
    const next = [{ address: n, notedAt: now }, ...rest].slice(0, MAX_TRUSTED);
    localStorage.setItem(TRUST_KEY, JSON.stringify(next));
  } catch {
    /* quota / private */
  }
}

export type LookalikeHit = {
  trusted: string;
  head: string;
  tail: string;
  /** One-based hex digit position, excluding the 0x prefix. */
  firstDifferentDigit: number;
  edgesMatch: boolean;
};

/**
 * Same first EDGE + last EDGE hex as a known address, but not identical.
 * That is the classic clipboard / history poison shape.
 */
export function findLookalike(
  candidate: string,
  trusted: readonly string[],
): LookalikeHit | null {
  const c = normalizeAddr(candidate);
  if (!c) return null;
  const head = c.slice(2, 2 + EDGE);
  const tail = c.slice(-EDGE);
  for (const tRaw of trusted) {
    const t = normalizeAddr(tRaw);
    if (!t || t === c) continue;
    const digits = c.slice(2);
    const trustedDigits = t.slice(2);
    const firstDifference = Array.from(digits).findIndex((digit, i) => digit !== trustedDigits[i]);
    const edgesMatch = t.slice(2, 2 + EDGE) === head && t.slice(-EDGE) === tail;
    if (edgesMatch || digits.slice(firstDifference + 1) === trustedDigits.slice(firstDifference + 1)) {
      return { trusted: t, head, tail, edgesMatch, firstDifferentDigit: firstDifference + 1 };
    }
  }
  return null;
}

export function addressDefenseHints(args: {
  recipient?: string | null;
  fromAddress?: string | null;
  /** Extra known-good destinations (desk book + hop receive). */
  trustedAddresses?: readonly string[] | null;
  /** When true, always include the standing poison tip if recipient set. */
  includePoisonTip?: boolean;
}): { tone: "ok" | "warn" | "info"; text: string }[] {
  const out: { tone: "ok" | "warn" | "info"; text: string }[] = [];
  const to = args.recipient?.trim() ?? "";
  if (!to) return out;

  if (!isHexAddr(to)) {
    out.push({ tone: "warn", text: "Recipient is not a 0x address" });
    return out;
  }

  const history = readTrustedDests();
  const deskAddresses = args.trustedAddresses ?? [];
  const book = [...deskAddresses, ...history.map((x) => x.address)];
  const from = args.fromAddress?.trim();
  if (from) book.push(from);

  const nTo = normalizeAddr(to);
  const hit = findLookalike(to, book);
  if (hit) {
    out.push({
      tone: "warn",
      text: hit.edgesMatch
        ? `Lookalike address — start ${hit.head}… and end …${hit.tail} match a known address. The first difference is at digit ${hit.firstDifferentDigit} after 0x. Verify the middle against your intended destination.`
        : `One digit differs from a known address at position ${hit.firstDifferentDigit} after 0x. Verify the full address against your intended destination.`,
    });
  } else if (history.some((entry) => entry.address === nTo)) {
    out.push({
      tone: "ok",
      text: "Matches a destination you already clear-signed to on this desk",
    });
  } else if (nTo && deskAddresses.some((address) => normalizeAddr(address) === nTo)) {
    out.push({ tone: "info", text: "Matches a known destination supplied by the desk" });
  }

  const nFrom = from ? normalizeAddr(from) : null;
  if (nTo && nFrom && nTo === nFrom) {
    out.push({ tone: "info", text: "Sending to the same address that holds the bag" });
  }

  if (args.includePoisonTip !== false) {
    out.push({
      tone: "info",
      text: "Never paste a From from a tiny inbound transfer as your next To — that is how address poison works",
    });
  }

  return out;
}

/** Split for UI: head · middle · tail so eyes verify the middle. */
export function splitAddrForVerify(raw: string): {
  head: string;
  mid: string;
  tail: string;
  checksum: string;
} | null {
  const n = normalizeAddr(raw);
  if (!n) return null;
  let checksum = n;
  try {
    checksum = getAddress(n);
  } catch {
    /* keep lower */
  }
  return {
    head: checksum.slice(0, 2 + EDGE),
    mid: checksum.slice(2 + EDGE, -EDGE),
    tail: checksum.slice(-EDGE),
    checksum,
  };
}
