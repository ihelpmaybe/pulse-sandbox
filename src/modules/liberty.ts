/**
 * Liberty Swap — live V3 quote API + fee pack + deep-link open.
 */
import { type FeeHop, type FeeLeg } from "../fees/types";
import type { LibertyQuoteDirection } from "../chain/liberty";
import type { LibertyQuoteSettle } from "../chain/libertySettle";
import {
  DEFAULT_LIBERTY_FEE_PACK,
  resolveLibertyFeePack,
  type LibertyFeePack,
} from "../fees/libertyPack";

export type { LibertyFeePack } from "../fees/libertyPack";
export {
  DEFAULT_LIBERTY_FEE_PACK,
  defaultLibertyFeePack,
  resolveLibertyFeePack,
} from "../fees/libertyPack";
export { patchLibertyFeePack } from "../fees/libertyPack";

export const LIBERTY_ORIGIN = "https://libertyswap.finance";

export const LIBERTY_MODULE = {
  id: "entry-liberty",
  type: "liberty" as const,
  label: "Liberty Swap",
  law: "apis.libertyswap.finance quote · fee pack · open site · no desk broadcast",
} as const;

export type LibertyLastQuote = {
  destHuman: string;
  protocolPct: number;
  routeType: string;
  srcChain: number;
  dstChain?: number;
  direction?: LibertyQuoteDirection;
  at: number;
  /** smallest units from quote API — for Fee Map live stamp */
  amountInWei?: string;
  destAmountWei?: string;
  /** Producer venue — Fee Map pull filter */
  venueId?: "liberty";
  settle?: LibertyQuoteSettle | null;
};

export type LibertyNodeData = {
  label: string;
  law: string;
  origin: string;
  feePack: LibertyFeePack;
  lastQuote?: LibertyLastQuote | null;
  /** Chip / panel inbound From-chain (BSC · Robinhood · Solana …). */
  preferredSrcChain?: number | null;
};

export function defaultLibertyNodeData(): LibertyNodeData {
  return {
    label: LIBERTY_MODULE.label,
    law: LIBERTY_MODULE.law,
    origin: LIBERTY_ORIGIN,
    feePack: DEFAULT_LIBERTY_FEE_PACK,
    lastQuote: null,
    preferredSrcChain: null,
  };
}

export function libertyFeeHopFromData(data: LibertyNodeData): FeeHop {
  const pack = resolveLibertyFeePack(data.feePack);
  return {
    id: "hop-liberty",
    label: LIBERTY_MODULE.label,
    role: "bridge",
    legs: pack.legs.map((leg: FeeLeg) => ({ ...leg })),
  };
}

export function resetLibertyFeePack(): LibertyFeePack {
  return {
    ...DEFAULT_LIBERTY_FEE_PACK,
    legs: DEFAULT_LIBERTY_FEE_PACK.legs.map((leg) => ({ ...leg })),
  };
}