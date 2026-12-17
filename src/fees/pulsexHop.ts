/**
 * PulseX swap fee hop — pool bps + optional RPC gas (fail-soft).
 */
import type { Address, Hex } from 'viem';
import { rpcCall } from '../lib/rpcCall';
import { applyLegs } from './computeLegs';
import type { FeeHop, FeeLeg } from './types';

/**
 * PulseX v2 standard swap fee ≈ 0.29% → **29 bps** (Uniswap V2–class;
 * matches `fees/presets` CORRIDOR_PLS_PITEX_SWAP). claim_grade: guessed until factory fee read.
 */
export const PULSEX_POOL_FEE_BPS = 29;

const BPS_DENOM = 10_000n;

export function approxPoolFeeFromAmountIn(amountIn: bigint): bigint {
  if (amountIn <= 0n) return 0n;
  return (amountIn * BigInt(PULSEX_POOL_FEE_BPS)) / BPS_DENOM;
}

export type BuildPulsexSwapFeeHopArgs = {
  amountIn: bigint;
  quoteOut: bigint;
  gasWei?: bigint;
};

/** Single DEX hop: LP pool fee leg + optional gas leg (estimate). */
export function buildPulsexSwapFeeHop(args: BuildPulsexSwapFeeHopArgs): FeeHop {
  const legs: FeeLeg[] = [
    {
      id: 'pulsex-pool-fee',
      label: 'PulseX pool fee',
      kind: 'pct',
      bps: PULSEX_POOL_FEE_BPS,
      source: 'manual',
      note: '0.29% LP fee (29 bps); claim_grade guessed',
    },
  ];

  if (args.gasWei !== undefined && args.gasWei > 0n) {
    legs.push({
      id: 'pulsex-swap-gas',
      label: 'Swap gas (est.)',
      kind: 'gas',
      flatWei: args.gasWei.toString(),
      source: 'estimate',
      note: 'Native PLS; not deducted from token notional',
    });
  }

  void args.amountIn;
  void args.quoteOut;

  return {
    id: 'hop-pulsex-swap',
    label: 'PulseX',
    role: 'dex',
    legs,
  };
}

export type EstimateGasTx = {
  to: Address;
  data: Hex;
  value?: bigint;
};

/** Thin `eth_estimateGas` via `/rpc-proxy`; null on any failure. */
export async function estimateGasViaRpc(
  rpcUrl: string,
  from: Address,
  tx: EstimateGasTx,
): Promise<bigint | null> {
  const valueHex =
    tx.value !== undefined && tx.value > 0n
      ? (`0x${tx.value.toString(16)}` as Hex)
      : ('0x0' as Hex);

  try {
    const est = await rpcCall<Hex>(rpcUrl, 'eth_estimateGas', [
      {
        from,
        to: tx.to,
        data: tx.data,
        value: valueHex,
      },
    ]);
    if (!est.ok || !est.result) return null;
    const gas = BigInt(est.result);
    return gas >= 0n ? gas : null;
  } catch {
    return null;
  }
}

export type PulsexSwapFeeSummary = {
  poolFeeBps: number;
  poolFeeApprox: bigint;
  gasWei: bigint | null;
};

export function summarizePulsexSwapFees(
  amountIn: bigint,
  quoteOut: bigint,
  gasWei?: bigint | null,
): PulsexSwapFeeSummary {
  const hop = buildPulsexSwapFeeHop({
    amountIn,
    quoteOut,
    gasWei: gasWei ?? undefined,
  });
  const applied = applyLegs(amountIn, hop.legs);
  const poolLeg = applied.legs.find((l) => l.legId === 'pulsex-pool-fee');
  const gasLeg = applied.legs.find((l) => l.legId === 'pulsex-swap-gas');

  return {
    poolFeeBps: PULSEX_POOL_FEE_BPS,
    poolFeeApprox:
      poolLeg?.costBaseApprox ?? approxPoolFeeFromAmountIn(amountIn),
    gasWei:
      gasLeg && gasLeg.costBaseApprox > 0n
        ? gasLeg.costBaseApprox
        : gasWei != null && gasWei > 0n
          ? gasWei
          : null,
  };
}