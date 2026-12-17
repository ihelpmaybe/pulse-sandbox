import type { Address } from "viem";
import { aggregate3 } from "../lib/multicall3";
import { PULSE_DESK_CHAIN_ID } from "../modules/rpc-endpoints";
import { pinnedEthCall } from "../lib/ethCallReads";

export { pinnedEthCall as ethCall };

export async function readPairCalls(
  rpcUrl: string,
  pair: Address,
  fields: readonly { name: string; data: `0x${string}` }[],
  chainId = PULSE_DESK_CHAIN_ID,
) {
  const calls = fields.map(({ data }) => ({
    target: pair,
    allowFailure: true,
    callData: data,
  }));
  if (calls.length > 1 && chainId === PULSE_DESK_CHAIN_ID) {
    const batch = await aggregate3(rpcUrl, calls);
    if (batch.ok && batch.rows.length === fields.length) {
      return batch.rows.map((row, index) =>
        row.success && row.returnData !== "0x"
          ? { ok: true as const, data: row.returnData }
          : {
              ok: false as const,
              error: `Pair read failed: ${fields[index]!.name}`,
            },
      );
    }
  }
  return Promise.all(
    fields.map(({ data }) => pinnedEthCall(rpcUrl, pair, data)),
  );
}