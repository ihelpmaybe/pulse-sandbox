import type { FeeHopRole } from './types';

/**
 * Default native gas estimates per hop role (wei strings).
 * claim_grade: guessed — PulseChain / ETH-like ranges, not chain-fetched.
 */
const GAS_GUESS_WEI: Record<FeeHopRole, string> = {
  // claim_grade: guessed — card/bank on-ramp often off-chain; small approve/send if any
  onramp: '0',
  // claim_grade: guessed — bridge deposit ~150k–400k gas @ ~1–5 gwei PLC
  bridge: '800000000000000',
  // claim_grade: guessed — single-hop swap ~120k–180k
  dex: '350000000000000',
  // claim_grade: guessed — add/remove LP ~200k–350k
  lp: '500000000000000',
  // claim_grade: guessed — mixer / privacy route premium + extra tx
  privacy: '1200000000000000',
  // claim_grade: guessed — CEX/fiat withdraw + transfer
  withdraw: '600000000000000',
  // claim_grade: guessed — generic native transfer
  gas: '210000000000000',
  other: '300000000000000',
};

export const GAS_GUESS_WEI_BY_ROLE: Readonly<Record<FeeHopRole, string>> = GAS_GUESS_WEI;

export function gasGuessWeiForRole(role: FeeHopRole): bigint {
  const raw = GAS_GUESS_WEI[role] ?? GAS_GUESS_WEI.other;
  try {
    return BigInt(raw);
  } catch {
    return 0n;
  }
}