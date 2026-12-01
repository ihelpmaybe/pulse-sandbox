/** PulseChain block explorer — deep-link official scan (not an RPC). */

export const PULSE_BLOCKSCOUT_API = "https://api.scan.pulsechain.com/api";

export const PULSE_EXPLORER = {
  id: "pulse-explorer",
  type: "explorer" as const,
  label: "Block Explorer",
  role: "tx · address · contract truth",
  origin: "https://scan.pulsechain.com",
  api: PULSE_BLOCKSCOUT_API,
  chainId: 369,
  law: "official Pulse scan · deep-link, don’t rehost",
} as const;
