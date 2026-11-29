/** First-party Network module — PulseChain mainnet identity (RPC is a separate tile). */

export const PULSECHAIN = {
  id: "pulsechain",
  type: "network" as const,
  label: "PulseChain",
  chainId: 369,
  currency: "PLS",
  explorer: "https://scan.pulsechain.com",
} as const;

export type NetworkModule = typeof PULSECHAIN;
