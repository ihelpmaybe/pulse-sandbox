/**
 * Hedron hive readers — view encoders for Hedron / HSIM (no wallet).
 * Mirrors HEX-watch read faces; used by desk smoke + future watch wire.
 */
import { encodeFunctionData, type Address, type Hex } from "viem";
import { HEDRON_CONTRACTS } from "./hedron";

/**
 * HDRN PRC-20 · same address as Hedron core (not eHEX 0x57fd…).
 * PulseX list + Blockscout 2026-11-28.
 */
export const HDRN_TOKEN =
  "0x3819f64f282bf135d62168C1e513280dAF905e06" as const satisfies Address;

/** ICSA · same face as Icosa writes (catalog ICSA). */
export const ICSA_TOKEN =
  "0xfc4913214444aF5c715cc9F7b52655e788A569ed" as const satisfies Address;

const hedronReadAbi = [
  {
    type: "function",
    name: "currentDay",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
] as const;

const hsimReadAbi = [
  {
    type: "function",
    name: "hsiCount",
    stateMutability: "view",
    inputs: [{ name: "hsiOwner", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
] as const;

const erc20SymbolAbi = [
  {
    type: "function",
    name: "symbol",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "string" }],
  },
] as const;

export function encodeHedronCurrentDay(): { to: Address; data: Hex } {
  return {
    to: HEDRON_CONTRACTS.hedron,
    data: encodeFunctionData({ abi: hedronReadAbi, functionName: "currentDay" }),
  };
}

export function encodeHsimHsiCount(owner: Address): { to: Address; data: Hex } {
  return {
    to: HEDRON_CONTRACTS.hsim,
    data: encodeFunctionData({
      abi: hsimReadAbi,
      functionName: "hsiCount",
      args: [owner],
    }),
  };
}

export function encodeErc20Symbol(token: Address): { to: Address; data: Hex } {
  return {
    to: token,
    data: encodeFunctionData({ abi: erc20SymbolAbi, functionName: "symbol" }),
  };
}