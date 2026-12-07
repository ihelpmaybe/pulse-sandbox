/**
 * Position plugs — HEX, Liquid Loans / Phiat / Powercity, PulseX LP & farms → one schema.
 */
import type { HexStakeRow } from "../chain/hexStakes";
import type { NineMmV3PositionRow } from "../chain/nineMmV3Positions";
import { formatNineMmPositionLine } from "../chain/nineMmV3Positions";
import type { PhiatAccountFace } from "../chain/phiat";
import type { DeskBagHolding } from "./portfolioBagCache";

export const DESK_POSITION_VERSION = 1 as const;

export type DeskPositionKind =
  | "hex-stake"
  | "liquid-loans-vault"
  | "phiat-lending"
  | "powercity-trove"
  | "pulsex-lp"
  | "pulsex-farm";

export type DeskPositionLeg = {
  asset: string;
  amountRaw: string;
};

export type DeskPositionV1 = {
  v: typeof DESK_POSITION_VERSION;
  kind: DeskPositionKind;
  protocol: string;
  id: string;
  wallet: string;
  observedAt: string;
  summary: string;
  collateral?: DeskPositionLeg;
  debt?: DeskPositionLeg;
  health?: string;
  extras?: Record<string, string | number | boolean | null>;
};

function atIso(iso?: string): string {
  return iso?.trim() || new Date().toISOString();
}

export function plugHexStake(
  wallet: string,
  row: HexStakeRow,
  observedAt?: string,
): DeskPositionV1 {
  const t = atIso(observedAt);
  return {
    v: DESK_POSITION_VERSION,
    kind: "hex-stake",
    protocol: "HEX",
    id: `hex-stake-${row.stakeId}`,
    wallet,
    observedAt: t,
    summary: `Stake #${row.stakeId} · ${row.formattedHex} HEX · ${row.stakedDays}d`,
    collateral: { asset: "HEX", amountRaw: row.hearts.toString() },
    extras: {
      index: row.index,
      stakeShares: row.stakeShares.toString(),
      lockedDay: row.lockedDay,
      unlockedDay: row.unlockedDay,
      isAutoStake: row.isAutoStake,
    },
  };
}

export function plugLiquidLoansVault(
  wallet: string,
  trove: { debt: bigint; coll: bigint },
  observedAt?: string,
): DeskPositionV1 {
  const t = atIso(observedAt);
  return {
    v: DESK_POSITION_VERSION,
    kind: "liquid-loans-vault",
    protocol: "Liquid Loans",
    id: "ll-vault",
    wallet,
    observedAt: t,
    summary: `Vault · coll ${trove.coll.toString()} wei PLS · debt ${trove.debt.toString()} USDL`,
    collateral: { asset: "PLS", amountRaw: trove.coll.toString() },
    debt: { asset: "USDL", amountRaw: trove.debt.toString() },
  };
}

export function plugPhiatLending(
  wallet: string,
  face: Extract<PhiatAccountFace, { ok: true }>,
  observedAt?: string,
): DeskPositionV1 {
  const t = atIso(observedAt);
  const hf =
    face.healthFactor > 10n ** 30n
      ? "∞"
      : `${Number((face.healthFactor * 100n) / 10n ** 18n) / 100}`;
  return {
    v: DESK_POSITION_VERSION,
    kind: "phiat-lending",
    protocol: "Phiat",
    id: "phiat-account",
    wallet,
    observedAt: t,
    summary: `Lending · coll ${face.collWei.toString()} · debt ${face.debtWei.toString()} · HF ${hf}`,
    collateral: { asset: "ETH (index)", amountRaw: face.collWei.toString() },
    debt: { asset: "ETH (index)", amountRaw: face.debtWei.toString() },
    health: hf,
    extras: {
      availableBorrowsWei: face.availableBorrowsWei.toString(),
    },
  };
}

export function plugPowercityTrove(
  wallet: string,
  productLabel: string,
  trove: { debt: bigint; coll: bigint },
  icrLabel?: string,
  observedAt?: string,
): DeskPositionV1 {
  const t = atIso(observedAt);
  return {
    v: DESK_POSITION_VERSION,
    kind: "powercity-trove",
    protocol: productLabel,
    id: `pc-trove-${productLabel.toLowerCase().replace(/\s+/g, "-")}`,
    wallet,
    observedAt: t,
    summary: `Trove · coll ${trove.coll.toString()} · debt ${trove.debt.toString()}${icrLabel ? ` · ICR ${icrLabel}` : ""}`,
    collateral: { asset: "collateral", amountRaw: trove.coll.toString() },
    debt: { asset: "stable", amountRaw: trove.debt.toString() },
    health: icrLabel,
  };
}

export function plugPulsexLpFromBag(
  wallet: string,
  holding: DeskBagHolding,
  observedAt?: string,
): DeskPositionV1 | null {
  const kind = holding.kind.toLowerCase();
  if (!kind.includes("lp") && !kind.includes("pair")) return null;
  const t = atIso(observedAt);
  const addr = holding.tokenAddress ?? "unknown";
  return {
    v: DESK_POSITION_VERSION,
    kind: "pulsex-lp",
    protocol: "PulseX",
    id: `pulsex-lp-${addr.toLowerCase()}`,
    wallet,
    observedAt: t,
    summary: `${holding.symbol} · ${holding.amount} · ${kind}`,
    collateral: { asset: holding.symbol, amountRaw: String(holding.amount) },
    extras: { tokenAddress: addr, pricedUsd: holding.usd },
  };
}

export function plugPulsexFarmStake(
  wallet: string,
  stake: { pid: number; amount: bigint; pending?: bigint },
  observedAt?: string,
): DeskPositionV1 {
  const t = atIso(observedAt);
  return {
    v: DESK_POSITION_VERSION,
    kind: "pulsex-farm",
    protocol: "PulseX MasterChef",
    id: `pulsex-farm-pool-${stake.pid}`,
    wallet,
    observedAt: t,
    summary: `Farm pool ${stake.pid} · staked ${stake.amount.toString()}`,
    collateral: { asset: `pool-${stake.pid}-LP`, amountRaw: stake.amount.toString() },
    extras: { pending: stake.pending?.toString() ?? null },
  };
}

export function plugNineMmV3Lp(
  wallet: string,
  row: NineMmV3PositionRow,
  observedAt?: string,
): DeskPositionV1 {
  const t = atIso(observedAt);
  return {
    v: DESK_POSITION_VERSION,
    kind: "pulsex-lp",
    protocol: "9mm V3",
    id: `9mm-v3-${row.tokenId.toString()}`,
    wallet,
    observedAt: t,
    summary: formatNineMmPositionLine(row),
    collateral: { asset: "liquidity", amountRaw: row.liquidity.toString() },
    extras: {
      fee: row.fee,
      token0: row.token0,
      token1: row.token1,
      tickLower: row.tickLower,
      tickUpper: row.tickUpper,
    },
  };
}

/** Scan bag holdings for LP-shaped rows. */
export function plugsPulsexLpFromBag(
  wallet: string,
  holdings: DeskBagHolding[],
  observedAt?: string,
): DeskPositionV1[] {
  return holdings
    .map((h) => plugPulsexLpFromBag(wallet, h, observedAt))
    .filter((p): p is DeskPositionV1 => p !== null);
}