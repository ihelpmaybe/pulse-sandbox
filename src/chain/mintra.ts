/**
 * Mintra Marketplace V2 — DirectListings (Blockscout verified).
 * 0x11B8fa3F…33645 · thirdweb-style IDirectListings + bulkBuyFromListing.
 */
import {
  decodeFunctionData,
  encodeFunctionData,
  getAddress,
  isAddress,
  maxUint256,
  type Address,
  type Hex,
} from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import { fetchContractFace, formatWriteFace, type ContractFace } from "./abiFace";
import { preparedToPlan } from "./actions/preparedToPlan";
import { PROVEX_PULSE_USDC } from "../modules/provex";

export const MINTRA_DIRECT_LISTINGS =
  "0x11B8fa3FEa40262CF0c82e4FA36b5e18E1B33645" as const satisfies Address;

/** Desk constant for native PLS listings — paste listing currency from getListing. */
export const MINTRA_PLS_CURRENCY =
  "0x0000000000000000000000000000000000000000" as const satisfies Address;

export const MINTRA_TRADER_WRITES = [
  "bulkBuyFromListing",
  "createListing",
  "cancelListing",
  "updateListing",
] as const;

const listingsAbi = [
  {
    type: "function",
    name: "bulkBuyFromListing",
    stateMutability: "payable",
    inputs: [
      { name: "_listingId", type: "uint256[]" },
      { name: "_buyFor", type: "address[]" },
      { name: "_quantity", type: "uint256[]" },
      { name: "_currency", type: "address[]" },
      { name: "_expectedTotalPrice", type: "uint256[]" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "createListing",
    stateMutability: "nonpayable",
    inputs: [
      {
        name: "_params",
        type: "tuple",
        components: [
          { name: "assetContract", type: "address" },
          { name: "tokenId", type: "uint256" },
          { name: "quantity", type: "uint256" },
          { name: "currency", type: "address" },
          { name: "pricePerToken", type: "uint256" },
          { name: "startTimestamp", type: "uint128" },
          { name: "endTimestamp", type: "uint128" },
          { name: "reserved", type: "bool" },
        ],
      },
    ],
    outputs: [{ name: "listingId", type: "uint256" }],
  },
  {
    type: "function",
    name: "cancelListing",
    stateMutability: "nonpayable",
    inputs: [{ name: "_listingId", type: "uint256" }],
    outputs: [],
  },
] as const;

export function reviewMintraCall(chainId: number, to: string, data: Hex) {
  if (chainId !== 369 || to.toLowerCase() !== MINTRA_DIRECT_LISTINGS.toLowerCase()) return null;
  try {
    return decodeFunctionData({ abi: listingsAbi, data });
  } catch {
    return null;
  }
}

export function mintraTraderWriteSummary(): string {
  return MINTRA_TRADER_WRITES.join(", ");
}

export async function digMintraFace(): Promise<ContractFace | { error: string }> {
  const r = await fetchContractFace(MINTRA_DIRECT_LISTINGS);
  if (!r.ok) return { error: r.error };
  return r;
}

export function formatMintraDigFace(face: ContractFace): string {
  return formatWriteFace(face, 20);
}

function parseAddr(raw: string, label: string): Address | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `${label} required` };
  if (!isAddress(s)) return { error: `${label}: bad address` };
  return getAddress(s);
}

const UINT128_MAX = (1n << 128n) - 1n;

function parseUint(raw: string, label: string): bigint | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `${label} required` };
  try {
    const v = BigInt(s);
    if (v < 0n || v > maxUint256) return { error: `${label}: must fit uint256` };
    return v;
  } catch {
    return { error: `${label}: bad number` };
  }
}

function parseBool(raw: string): boolean | { error: string } {
  const s = raw.trim().toLowerCase();
  if (s === "true" || s === "1") return true;
  if (s === "false" || s === "0") return false;
  return { error: "reserved: true/false" };
}

export function prepareMintraBuyListing(args: {
  listingId: string;
  buyFor: string;
  quantity: string;
  currency: string;
  expectedTotalPrice: string;
  valueWei?: string;
}): ClearSignPlan | { error: string } {
  const listingId = parseUint(args.listingId, "listingId");
  if (typeof listingId === "object") return listingId;
  const buyFor = parseAddr(args.buyFor, "buyFor");
  if (typeof buyFor === "object") return buyFor;
  const quantity = parseUint(args.quantity, "quantity");
  if (typeof quantity === "object") return quantity;
  const currency = parseAddr(args.currency, "currency");
  if (typeof currency === "object") return currency;
  const expectedTotalPrice = parseUint(args.expectedTotalPrice, "expectedTotalPrice");
  if (typeof expectedTotalPrice === "object") return expectedTotalPrice;

  let value = 0n;
  if (args.valueWei?.trim()) {
    const v = parseUint(args.valueWei, "value");
    if (typeof v === "object") return v;
    value = v;
  } else if (
    currency.toLowerCase() === MINTRA_PLS_CURRENCY.toLowerCase()
  ) {
    value = expectedTotalPrice;
  }

  const data = encodeFunctionData({
    abi: listingsAbi,
    functionName: "bulkBuyFromListing",
    args: [
      [listingId],
      [buyFor],
      [quantity],
      [currency],
      [expectedTotalPrice],
    ],
  });

  return preparedToPlan(
    "nft.market.buy",
    "Mintra · bulkBuyFromListing",
    { to: MINTRA_DIRECT_LISTINGS, data: data as Hex, value },
    "Mintra · buy listing",
  );
}

export function prepareMintraCreateListing(args: {
  assetContract: string;
  tokenId: string;
  quantity: string;
  currency: string;
  pricePerToken: string;
  startTimestamp: string;
  endTimestamp: string;
  reserved: string;
}): ClearSignPlan | { error: string } {
  const assetContract = parseAddr(args.assetContract, "assetContract");
  if (typeof assetContract === "object") return assetContract;
  const tokenId = parseUint(args.tokenId, "tokenId");
  if (typeof tokenId === "object") return tokenId;
  const quantity = parseUint(args.quantity, "quantity");
  if (typeof quantity === "object") return quantity;
  const currency = parseAddr(args.currency, "currency");
  if (typeof currency === "object") return currency;
  const pricePerToken = parseUint(args.pricePerToken, "pricePerToken");
  if (typeof pricePerToken === "object") return pricePerToken;
  const startTs = parseUint(args.startTimestamp, "startTimestamp");
  if (typeof startTs === "object") return startTs;
  if (startTs > UINT128_MAX) return { error: "startTimestamp: must fit uint128" };
  const endTs = parseUint(args.endTimestamp, "endTimestamp");
  if (typeof endTs === "object") return endTs;
  if (endTs > UINT128_MAX) return { error: "endTimestamp: must fit uint128" };
  const reserved = parseBool(args.reserved);
  if (typeof reserved === "object") return reserved;

  const data = encodeFunctionData({
    abi: listingsAbi,
    functionName: "createListing",
    args: [
      {
        assetContract,
        tokenId,
        quantity,
        currency,
        pricePerToken,
        startTimestamp: startTs,
        endTimestamp: endTs,
        reserved,
      },
    ],
  });

  return preparedToPlan(
    "nft.market.list",
    "Mintra · createListing",
    { to: MINTRA_DIRECT_LISTINGS, data: data as Hex, value: 0n },
    "Mintra · list NFT",
  );
}

export function prepareMintraCancelListing(args: {
  listingId: string;
}): ClearSignPlan | { error: string } {
  const listingId = parseUint(args.listingId, "listingId");
  if (typeof listingId === "object") return listingId;

  const data = encodeFunctionData({
    abi: listingsAbi,
    functionName: "cancelListing",
    args: [listingId],
  });

  return preparedToPlan(
    "nft.market.cancel",
    "Mintra · cancelListing",
    { to: MINTRA_DIRECT_LISTINGS, data: data as Hex, value: 0n },
    "Mintra · cancel listing",
  );
}

/** Common Pulse listing currency — bridged USDC (same token ProveX cites). */
export const MINTRA_DEFAULT_ERC20_CURRENCY = PROVEX_PULSE_USDC;
