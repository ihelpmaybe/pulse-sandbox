/** ERC-20 balanceOf via allowlisted RPC proxy + viem encode/decode. */

import { decodeFunctionResult, encodeFunctionData, erc20Abi, multicall3Abi, type Address, type Hex } from "viem";
import { pulsechain } from "viem/chains";
import { mapLimit, POLITE } from "./polite";
import { formatUnits } from "../chain/pulsex";
import { decodeUint256 } from "../chain/decodeUint256";
import { fetchNativeBalance } from "./ethBalance";
import { rpcCall } from "./rpcCall";

export { formatUnits };

/** Read the core basket at one block, using the desk's selected RPC. */
export async function fetchCoinBalances<C extends { id: string; address: string; decimals: number }>(
  rpcUrl: string,
  coins: readonly C[],
  owner: string,
) {
  if (coins.length === 0) return [];
  const multicall = pulsechain.contracts.multicall3.address;
  try {
    const calls = coins.map((coin) => {
      const native = coin.id === "pls" || isNativeCoin(coin.address);
      return {
        target: native ? multicall : coin.address as Address,
        allowFailure: true,
        callData: native
          ? encodeFunctionData({ abi: multicall3Abi, functionName: "getEthBalance", args: [owner as Address] })
          : encodeFunctionData({ abi: erc20Abi, functionName: "balanceOf", args: [owner as Address] }),
      };
    });
    const data = encodeFunctionData({ abi: multicall3Abi, functionName: "aggregate3", args: [calls] });
    const response = await rpcCall<Hex>(rpcUrl, "eth_call", [{ to: multicall, data }, "latest"]);
    if (response.ok) {
      const rows = decodeFunctionResult({ abi: multicall3Abi, functionName: "aggregate3", data: response.result });
      if (rows.length === coins.length) {
        return coins.map((coin, index) => {
          const row = rows[index]!;
          const raw = row.success ? decodeUint256(row.returnData) : null;
          const r = raw !== null
            ? { ok: true as const, raw }
            : { ok: false as const, error: "Balance unavailable" };
          return { coin, r };
        });
      }
    }
  } catch {
    // Some RPCs have no Multicall3 deployment.
  }
  return mapLimit([...coins], POLITE.balanceConcurrency, async (coin) => ({
    coin, r: await fetchCoinBalance(rpcUrl, coin, owner),
  }));
}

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
      return { ok: false, error: "Contract returned no balance data" };
    }
    const raw = decodeUint256(call.result);
    if (raw === null) return { ok: false, error: "Invalid ERC-20 balance response" };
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
