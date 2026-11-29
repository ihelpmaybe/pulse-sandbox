/**
 * Per-hop fee builders — guessable gas, LP (dex bps), privacy premium.
 * See lab/fees/gas-and-lp.md for units vs measured RPC.
 */
import { PULSEX_POOL_FEE_BPS } from './pulsexHop';
import type { FeeHop, FeeLeg } from './types';

/** ERC-20 approve — lab guess (PLS wei total on gas leg). */
export const GAS_WEI_APPROVE = '2000000000000000';
/** Single PulseX swap — lab guess. */
export const GAS_WEI_SWAP = '6000000000000000';
/** Approve + swap bundle — matches fees/presets CORRIDOR_PLS_PITEX_SWAP. */
export const GAS_WEI_APPROVE_SWAP = '8000000000000000';
/** addLiquidityETH — lab guess. */
export const GAS_WEI_LP_ADD_ETH = '11000000000000000';
/** Two-token addLiquidity (+ approves) — lab guess. */
export const GAS_WEI_LP_ADD_PAIR = '14000000000000000';
/** Bridge receive / claim — lab guess. */
export const GAS_WEI_BRIDGE_CLAIM = '5000000000000000';

/** Default slippage buffer on dexSwapGuess (bps). */
export const DEX_DEFAULT_SLIPPAGE_BPS = 50;

/** Example privacy surcharge for docs / corridors (bps). */
export const PRIVACY_PREMIUM_BPS_EXAMPLE = 75;

/** eth_gasPrice on public RPC 2026-11-28 — raw; do not use as Ethereum gwei. */
export const MEASURED_PULSE_GAS_PRICE_HEX = '0x21a500d21f35b' as const;

export type LpAddVariant = 'ethPair' | 'tokenPair';

export type DexSwapGuessOpts = {
  /** Include separate approve + swap gas legs (default true). */
  includeApprove?: boolean;
  slippageBps?: number;
  /** Override swap gas flatWei string. */
  swapGasWei?: string;
  hopId?: string;
  hopLabel?: string;
};

function weiString(wei: bigint | string): string {
  return typeof wei === 'bigint' ? wei.toString() : wei.trim();
}

/** Native PLS execution cost leg; does not reduce token notional in compute. */
export function gasLeg(
  wei: bigint | string,
  note?: string,
  overrides?: Partial<Pick<FeeLeg, 'id' | 'label' | 'source'>>,
): FeeLeg {
  const flatWei = weiString(wei);
  return {
    id: overrides?.id ?? `gas-${flatWei.slice(0, 10)}`,
    label: overrides?.label ?? 'Gas (est.)',
    kind: 'gas',
    flatWei,
    source: overrides?.source ?? 'estimate',
    note: note ?? 'Native PLS; guessed lab budget — see lab/fees/gas-and-lp.md',
  };
}

/** DEX hop: PulseX pool bps + slippage + optional approve/swap gas legs. */
export function dexSwapGuess(opts: DexSwapGuessOpts = {}): FeeHop {
  const includeApprove = opts.includeApprove !== false;
  const slippageBps = opts.slippageBps ?? DEX_DEFAULT_SLIPPAGE_BPS;

  const legs: FeeLeg[] = [
    {
      id: 'dex-pool-fee',
      label: 'PulseX pool fee',
      kind: 'pct',
      bps: PULSEX_POOL_FEE_BPS,
      source: 'manual',
      note: '0.29% LP fee (29 bps); claim_grade guessed',
    },
    {
      id: 'dex-slippage',
      label: 'Slippage buffer',
      kind: 'slippage',
      bps: slippageBps,
      source: 'estimate',
    },
  ];

  if (includeApprove) {
    legs.push(
      gasLeg(GAS_WEI_APPROVE, 'ERC-20 approve (guess)', {
        id: 'dex-gas-approve',
        label: 'Approve gas (est.)',
      }),
    );
  }

  legs.push(
    gasLeg(opts.swapGasWei ?? GAS_WEI_SWAP, 'PulseX swapExact* (guess)', {
      id: 'dex-gas-swap',
      label: 'Swap gas (est.)',
    }),
  );

  return {
    id: opts.hopId ?? 'hop-dex-swap-guess',
    label: opts.hopLabel ?? 'PulseX swap (guess)',
    role: 'dex',
    legs,
  };
}

/** LP hop: mint liquidity gas only (no pool bps at deposit). */
export function lpAddGuess(variant: LpAddVariant = 'ethPair'): FeeHop {
  const isEthPair = variant === 'ethPair';
  const legs: FeeLeg[] = [];

  if (isEthPair) {
    legs.push(
      gasLeg(GAS_WEI_APPROVE, 'approve token leg before addLiquidityETH', {
        id: 'lp-gas-approve',
        label: 'Approve gas (est.)',
      }),
      gasLeg(GAS_WEI_LP_ADD_ETH, 'addLiquidityETH (guess)', {
        id: 'lp-gas-add',
        label: 'Add liquidity gas (est.)',
      }),
    );
  } else {
    legs.push(
      gasLeg(GAS_WEI_APPROVE, 'approve token A', {
        id: 'lp-gas-approve-a',
        label: 'Approve A gas (est.)',
      }),
      gasLeg(GAS_WEI_APPROVE, 'approve token B', {
        id: 'lp-gas-approve-b',
        label: 'Approve B gas (est.)',
      }),
      gasLeg(GAS_WEI_LP_ADD_PAIR, 'addLiquidity two ERC-20 (guess)', {
        id: 'lp-gas-add',
        label: 'Add liquidity gas (est.)',
      }),
    );
  }

  return {
    id: isEthPair ? 'hop-lp-add-eth-guess' : 'hop-lp-add-pair-guess',
    label: isEthPair ? 'LP add (PLS pair, guess)' : 'LP add (token pair, guess)',
    role: 'lp',
    legs,
  };
}

/** Privacy path surcharge as pct leg on dedicated hop. */
export function privacyPremiumGuess(bps: number): FeeHop {
  const safeBps = Number.isFinite(bps) && bps >= 0 ? Math.trunc(bps) : 0;
  return {
    id: 'hop-privacy-premium-guess',
    label: 'Privacy premium (guess)',
    role: 'privacy',
    legs: [
      {
        id: 'privacy-premium-pct',
        label: 'Privacy / mixer surcharge',
        kind: 'pct',
        bps: safeBps,
        source: 'manual',
        note: 'No on-chain oracle in sandbox; set bps per path',
      },
    ],
  };
}

/** Standalone gas hop (bridge claim, misc). */
export function bridgeClaimGasGuessHop(): FeeHop {
  return {
    id: 'hop-bridge-claim-gas-guess',
    label: 'Bridge claim gas (guess)',
    role: 'bridge',
    legs: [
      gasLeg(GAS_WEI_BRIDGE_CLAIM, 'Pulse receive / claim tx (guess)', {
        id: 'bridge-claim-gas',
        label: 'Claim gas (est.)',
      }),
    ],
  };
}