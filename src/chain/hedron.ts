/**
 * Hedron + HSIM — Blockscout-verified write faces (ABI-first).
 * Hedron 0x3819f64f… · HSIM 0x8BD3d147…
 */
import { type Address } from "viem";

export const HEDRON_CONTRACTS = {
  hedron: "0x3819f64f282bf135d62168C1e513280dAF905e06",
  hsim: "0x8BD3d1472A656e312E94fB1BbdD599B8C51D18e3",
} as const satisfies Record<string, Address>;

export {
  HDRN_TOKEN,
  ICSA_TOKEN,
  encodeErc20Symbol,
  encodeHedronCurrentDay,
  encodeHsimHsiCount,
} from "./hedronReads";

export {
  prepareHedronClaimInstanced,
  prepareHedronClaimNative,
  prepareHedronLoanInstanced,
  prepareHedronLoanLiquidate,
  prepareHedronLoanLiquidateBid,
  prepareHedronLoanLiquidateExit,
  prepareHedronLoanPayment,
  prepareHedronLoanPayoff,
  prepareHedronMintInstanced,
  prepareHedronMintNative,
  prepareHedronProofOfBenevolence,
  prepareHsimHexStakeDetokenize,
  prepareHsimHexStakeEnd,
  prepareHsimHexStakeStart,
  prepareHsimHexStakeTokenize,
  prepareHsimHsiTransfer,
} from "./actions/hedronPlans";