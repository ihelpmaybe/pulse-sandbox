/**
 * ProveX orchestrator — read-only protocolFee() via desk rpcCall.
 */
import {
  encodeFunctionData,
  decodeFunctionResult,
  type Address,
  type Hex,
} from "viem";
import { feeWeiToBps, formatFeePct } from "./omnibridgeFees";
import { gateQuote } from "../lib/polite";
import { rpcCall } from "../lib/rpcCall";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";

export const PROVEX_ORCHESTRATOR =
  "0xc5CcE8D7AAcFDa82111bC8896Eb0F8f49888d171" as const satisfies Address;

const orchestratorAbi = [
  {
    type: "function",
    name: "protocolFee",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "fee", type: "uint256" }],
  },
] as const;

export type ProveXFeeReadOk = {
  ok: true;
  protocolFeeWei: bigint;
  protocolBps: number;
  protocolPctLabel: string;
  rpcUrl: string;
};

export type ProveXFeeReadErr = { ok: false; error: string };

export { feeWeiToBps, formatFeePct };

export async function readProveXProtocolFee(
  rpcUrl: string = DEFAULT_RPC_URL,
): Promise<ProveXFeeReadOk | ProveXFeeReadErr> {
  const gated = gateQuote("provex");
  if (gated) return { ok: false, error: gated };
  const data = encodeFunctionData({
    abi: orchestratorAbi,
    functionName: "protocolFee",
    args: [],
  });
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: PROVEX_ORCHESTRATOR, data },
    "latest",
  ]);
  if (!call.ok) return { ok: false, error: call.error };
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "empty protocolFee result" };
  }
  try {
    const protocolFeeWei = decodeFunctionResult({
      abi: orchestratorAbi,
      functionName: "protocolFee",
      data: call.result,
    }) as bigint;
    const protocolBps = feeWeiToBps(protocolFeeWei);
    return {
      ok: true,
      protocolFeeWei,
      protocolBps,
      protocolPctLabel: formatFeePct(protocolFeeWei),
      rpcUrl,
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "protocolFee decode failed",
    };
  }
}