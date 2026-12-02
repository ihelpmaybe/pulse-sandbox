/**
 * Fixed probe targets for desk reach board.
 * HTTP up ≠ live product path — see lab/DESK-REACH.md.
 */

export type DeskReachTarget = {
  id: string;
  label: string;
  url: string;
  kind: "http" | "rpc";
  /** Expected module reality when up. */
  claim: "live" | "door" | "local";
  /** When set, RPC probes must return this chainId (honest lab/mainnet). */
  expectChainId?: number;
};

export const DESK_REACH_TARGETS: DeskReachTarget[] = [
  {
    id: "rpc-publicnode",
    label: "RPC publicnode",
    url: "https://pulsechain-rpc.publicnode.com",
    kind: "rpc",
    claim: "live",
    expectChainId: 369,
  },
  {
    id: "api-scan",
    label: "Blockscout API",
    url: "https://api.scan.pulsechain.com/api?module=block&action=eth_block_number",
    kind: "http",
    claim: "live",
  },
  {
    id: "api-scan-getabi",
    label: "Blockscout getabi",
    url: "https://api.scan.pulsechain.com/api?module=contract&action=getabi&address=0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39",
    kind: "http",
    claim: "live",
  },
  {
    id: "pulsex",
    label: "PulseX app",
    url: "https://app.pulsex.com/",
    kind: "http",
    claim: "door",
  },
  {
    id: "piteas",
    label: "Piteas app",
    url: "https://app.piteas.io/",
    kind: "http",
    claim: "door",
  },
  {
    id: "bridge",
    label: "Official bridge",
    url: "https://bridge.pulsechain.com/",
    kind: "http",
    claim: "door",
  },
  {
    id: "liberty",
    label: "Liberty site",
    url: "https://libertyswap.finance/",
    kind: "http",
    claim: "door",
  },
  {
    id: "liberty-api",
    label: "Liberty API",
    url: "https://apis.libertyswap.finance/v3/app/routers",
    kind: "http",
    claim: "live",
  },
  {
    id: "piteas-api",
    label: "Piteas API",
    url: "https://sdk.piteas.io/",
    kind: "http",
    claim: "live",
  },
  {
    id: "rubic-api",
    label: "Rubic API",
    url: "https://api-v2.rubic.exchange/api/info/status",
    kind: "http",
    claim: "live",
  },
  {
    id: "changenow-api",
    label: "ChangeNOW API",
    url: "https://vip-api.changenow.io/v3/exchange/estimate?help",
    kind: "http",
    claim: "live",
  },
  {
    id: "provex",
    label: "ProveX",
    url: "https://provex.com/",
    kind: "http",
    claim: "door",
  },
  {
    id: "coast",
    label: "0xCoast",
    url: "https://app.0xcoast.com/",
    kind: "http",
    claim: "door",
  },
  {
    id: "oldglory",
    label: "Old Glory Bank",
    url: "https://oldglorybank.com/nxtgen",
    kind: "http",
    claim: "door",
  },
  {
    id: "blubox",
    label: "BluBox",
    url: "https://blubox.watch/",
    kind: "http",
    claim: "door",
  },
  {
    id: "stats",
    label: "PulseStats",
    url: "https://www.pulsechainstats.com/",
    kind: "http",
    claim: "door",
  },
  {
    id: "pcl",
    label: "PulseCoinList",
    url: "https://pulsecoinlist.com/portfolio",
    kind: "http",
    claim: "door",
  },
  {
    id: "simpleswap",
    label: "SimpleSwap site",
    url: "https://simpleswap.io/",
    kind: "http",
    claim: "door",
  },
  {
    id: "simpleswap-api",
    label: "SimpleSwap API",
    url: "https://api.simpleswap.io/v3/currencies",
    kind: "http",
    claim: "door",
  },
  {
    id: "pulseswap-bridge",
    label: "PulseSwap bridge",
    url: "https://pulseswap.fi/bridge",
    kind: "http",
    claim: "door",
  },
  {
    id: "tokensex",
    label: "TokensExpress",
    url: "https://tokensex.link/",
    kind: "http",
    claim: "door",
  },
  {
    id: "ours-portfolio",
    label: "Ours :3131",
    url: "http://127.0.0.1:3131/",
    kind: "http",
    claim: "local",
  },
  {
    id: "local-rpc",
    label: "Local :8545 · Lite or Anvil",
    url: "http://127.0.0.1:8545",
    kind: "rpc",
    claim: "local",
    expectChainId: 369,
  },
  {
    id: "lite-rpc-hosted",
    label: "Lite RPC · Project Pi",
    url: "https://rpc.lite.projectpi.xyz",
    kind: "rpc",
    claim: "live",
    expectChainId: 369,
  },
  {
    id: "suite",
    label: "Trezor Suite",
    url: "http://127.0.0.1:21335/status/",
    kind: "http",
    claim: "local",
  },
  {
    id: "trezor-bridge",
    label: "Trezor Bridge",
    url: "http://127.0.0.1:21325/",
    kind: "http",
    claim: "local",
  },
];
