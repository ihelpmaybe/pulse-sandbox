/** ERC-20 balanceOf via allowlisted RPC proxy + viem encode/decode. */

import { decodeFunctionResult, encodeFunctionData, erc20Abi, type Address } from "viem";
import { formatUnits } from "../chain/pulsex";
import { fetchNativeBalance } from "./ethBalance";
import { rpcCall } from "./rpcCall";

export { formatUnits };

function isNativeCoin(token: string): boolean {
  const bare = token.replace(/^0x/i, "");
  return bare === "" || /^0+$/.test(bare);
}

export async function fetchTokenBalance(
  rpcUrl: string,
  token: string,
  owner: string,
  _decimals?: number,
): Promise<{ ok: true; raw: bigint } | { ok: false; error: string }> {
  try {
    const data = encodeFunctionData({
      abi: erc20Abi,
      functionName: "balanceOf",
      args: [owner as Address],
    });
    const call = await rpcCall<string>(rpcUrl, "eth_call", [
      { to: token, data },
      "latest",
    ]);
    if (!call.ok) return { ok: false, error: call.error };
    if (!call.result || call.result === "0x") {
      return { ok: true, raw: 0n };
    }
    const raw = decodeFunctionResult({
      abi: erc20Abi,
      functionName: "balanceOf",
      data: call.result as `0x${string}`,
    }) as bigint;
    return { ok: true, raw };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

export async function fetchCoinBalance(
  rpcUrl: string,
  coin: { id: string; address: string; decimals: number },
  owner: string,
): Promise<{ ok: true; raw: bigint } | { ok: false; error: string }> {
  if (coin.id === "pls" || isNativeCoin(coin.address)) {
    const r = await fetchNativeBalance(rpcUrl, owner);
    return r.ok ? { ok: true, raw: r.wei } : r;
  }
  return fetchTokenBalance(rpcUrl, coin.address, owner, coin.decimals);
}