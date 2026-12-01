/** Native PLS balance via allowlisted RPC proxy (polite rpcCall). */

import { rpcCall } from "./rpcCall";

export async function fetchNativeBalance(
  rpcUrl: string,
  address: string,
): Promise<{ ok: true; wei: bigint } | { ok: false; error: string }> {
  const r = await rpcCall<string>(rpcUrl, "eth_getBalance", [address, "latest"]);
  if (!r.ok) return { ok: false, error: r.error };
  if (!r.result) return { ok: false, error: "empty balance" };
  try {
    return { ok: true, wei: BigInt(r.result) };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

export function formatPls(wei: bigint, digits = 4): string {
  const base = 10n ** 18n;
  const whole = wei / base;
  const frac = wei % base;
  const fracStr = frac.toString().padStart(18, "0").slice(0, digits);
  return `${whole.toString()}.${fracStr}`;
}
