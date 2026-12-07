/**
 * Liquid Loans — optional pinned eth_call reads for fold faces (desk RPC only; MCP optional).
 * PROTOCOL-READS #74 — supplement paths, not a second loan stack.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  formatEther,
  formatUnits,
  type Address,
} from "viem";
import { pinnedEthCall } from "../lib/ethCallReads";
import { LL_CONTRACTS } from "./liquidLoans";

const stabilityPoolViewsAbi = [
  {
    type: "function",
    name: "getCompoundedLUSDDeposit",
    stateMutability: "view",
    inputs: [{ name: "_depositor", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "getDepositorPLSGain",
    stateMutability: "view",
    inputs: [{ name: "_depositor", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
] as const;

export type LlSpDepositorFace =
  | {
      ok: true;
      depositUsdl: string;
      plsGainPls: string;
      face: string;
    }
  | { ok: false; error: string };

/** Stability Pool compounded USDL + pending PLS gain — no MCP. */
export async function fetchLlSpDepositorFace(
  rpcUrl: string,
  depositor: Address,
): Promise<LlSpDepositorFace> {
  const depositData = encodeFunctionData({
    abi: stabilityPoolViewsAbi,
    functionName: "getCompoundedLUSDDeposit",
    args: [depositor],
  });
  const depositCall = await pinnedEthCall(
    rpcUrl,
    LL_CONTRACTS.stabilityPool,
    depositData,
  );
  if (!depositCall.ok) return depositCall;

  let deposit = 0n;
  try {
    deposit = decodeFunctionResult({
      abi: stabilityPoolViewsAbi,
      functionName: "getCompoundedLUSDDeposit",
      data: depositCall.data,
    }) as bigint;
  } catch {
    return { ok: false, error: "SP deposit decode failed" };
  }

  const gainData = encodeFunctionData({
    abi: stabilityPoolViewsAbi,
    functionName: "getDepositorPLSGain",
    args: [depositor],
  });
  const gainCall = await pinnedEthCall(
    rpcUrl,
    LL_CONTRACTS.stabilityPool,
    gainData,
  );
  if (!gainCall.ok) return gainCall;

  let plsGain = 0n;
  try {
    plsGain = decodeFunctionResult({
      abi: stabilityPoolViewsAbi,
      functionName: "getDepositorPLSGain",
      data: gainCall.data,
    }) as bigint;
  } catch {
    return { ok: false, error: "SP PLS gain decode failed" };
  }

  const depositUsdl = formatUnits(deposit, 18);
  const plsGainPls = formatEther(plsGain);
  return {
    ok: true,
    depositUsdl,
    plsGainPls,
    face: `SP · ${depositUsdl} USDL deposited · ${plsGainPls} PLS gain pending`,
  };
}