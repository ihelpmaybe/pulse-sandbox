/**
 * Stable JSON + SHA-256 for walk/pack provenance (browser subtle crypto).
 */

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (typeof value === "object" && value !== null) {
    const rec = value as Record<string, unknown>;
    const keys = Object.keys(rec).sort();
    const out: Record<string, unknown> = Object.create(null);
    for (const k of keys) out[k] = sortValue(rec[k]);
    return out;
  }
  return value;
}

export function stableJsonStringify(value: unknown): string {
  return JSON.stringify(sortValue(value));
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
