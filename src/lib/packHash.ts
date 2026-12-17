/**
 * Stable JSON + SHA-256 for walk/pack provenance (browser subtle crypto).
 */

const MAX_SORT_DEPTH = 64;

function sortValue(value: unknown, seen = new WeakSet<object>(), depth = 0): unknown {
  if (depth > MAX_SORT_DEPTH) {
    throw new Error("Payload exceeds canonical JSON nesting limit.");
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) throw new TypeError("Converting circular structure to JSON");
    seen.add(value);
    try {
      return value.map((item) => sortValue(item, seen, depth + 1));
    } finally {
      seen.delete(value);
    }
  }
  if (typeof value === "object" && value !== null) {
    if (seen.has(value)) throw new TypeError("Converting circular structure to JSON");
    seen.add(value);
    try {
      const maybeToJson = (value as { toJSON?: unknown }).toJSON;
      if (typeof maybeToJson === "function") {
        return sortValue(maybeToJson.call(value), seen, depth + 1);
      }
      const rec = value as Record<string, unknown>;
      const keys = Object.keys(rec).sort();
      const out: Record<string, unknown> = Object.create(null);
      for (const k of keys) out[k] = sortValue(rec[k], seen, depth + 1);
      return out;
    } finally {
      seen.delete(value);
    }
  }
  return value;
}

export function stableJsonStringify(value: unknown): string {
  return JSON.stringify(sortValue(value)) ?? "null";
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function contentHashSha256(value: unknown): Promise<string> {
  return sha256Hex(stableJsonStringify(value));
}

export function walkPackDigest(pack: import("../modules/walkPack").WalkPackV1): Promise<string> {
  const { sha256: _checksum, ...provenance } = pack.provenance;
  return contentHashSha256({ ...pack, provenance });
}
