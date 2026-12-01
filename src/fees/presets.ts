import { FEE_SCHEMA_VERSION, type Corridor } from './types';

/** PLS → bridge hop → PulseX swap (illustrative bps / gas placeholders). */
export const CORRIDOR_PLS_PITEX_SWAP: Corridor = {
  id: 'pls-pitex-swap-v1',
  label: 'PLS balance → PulseX swap',
  schemaVersion: FEE_SCHEMA_VERSION,
  amountInDecimals: 18,
  hops: [
    {
      id: 'hop-gas',
      label: 'Network gas',
      role: 'gas',
      legs: [
        {
          id: 'gas-approve-swap',
          label: 'Approve + swap gas (est.)',
          kind: 'gas',
          flatWei: '8000000000000000',
          source: 'estimate',
          note: 'Native PLS; not deducted from token notional',
        },
      ],
    },
    {
      id: 'hop-dex',
      label: 'PulseX',
      role: 'dex',
      legs: [
        {
          id: 'dex-fee',
          label: 'LP fee',
          kind: 'pct',
          bps: 29,
          source: 'manual',
        },
        {
          id: 'dex-slippage',
          label: 'Slippage buffer',
          kind: 'slippage',
          bps: 50,
          source: 'estimate',
        },
      ],
    },
  ],
};

/** Starter pack: bridge in + DEX (fees on bridged notional only). */
export const CORRIDOR_BRIDGE_DEX: Corridor = {
  id: 'bridge-dex-v1',
  label: 'Bridge → DEX',
  schemaVersion: FEE_SCHEMA_VERSION,
  hops: [
    {
      id: 'hop-bridge',
      label: 'Bridge',
      role: 'bridge',
      legs: [
        {
          id: 'bridge-pct',
          label: 'Bridge service fee',
          kind: 'pct',
          bps: 10,
          source: 'quote',
        },
        {
          id: 'bridge-flat',
          label: 'Bridge min fee',
          kind: 'flat',
          flatWei: '1000000000000000',
          source: 'quote',
        },
      ],
    },
    {
      id: 'hop-dex',
      label: 'DEX',
      role: 'dex',
      legs: [
        {
          id: 'dex-fee',
          label: 'Swap fee',
          kind: 'pct',
          bps: 30,
          source: 'manual',
        },
      ],
    },
  ],
};

export const FEE_PRESET_CORRIDORS: readonly Corridor[] = [
  CORRIDOR_PLS_PITEX_SWAP,
  CORRIDOR_BRIDGE_DEX,
] as const;