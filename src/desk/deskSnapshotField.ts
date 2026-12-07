import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";

/** Node and edge extensions may carry nested credentials from imported desks. */
export function deskSnapshotField(key: string, value: unknown): unknown {
  const field = key.replace(/[-_\s]/g, "").toLowerCase();
  if (/apikeys?$/.test(field) ||
      /^((extended)?privatekeys?|[xt]prv|secretkeys?|mnemonic(phrase)?|seed(phrase)?|recoveryphrase|accesstoken|refreshtoken|authorization|password)$/.test(field)) {
    return undefined;
  }
  if (typeof value === "string" && /^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      if (url.username || url.password ||
          Array.from(url.searchParams.keys()).some(k => /key|token|secret|password|signature/i.test(k)) ||
          /\/(v[23]|api-key)\/[a-z\d_-]{16,}\/?$/i.test(url.pathname)) {
        return field === "rpcurl" ? DEFAULT_RPC_URL : undefined;
      }
    } catch { /* Preserve ordinary non-URL text. */ }
  }
  return value;
}