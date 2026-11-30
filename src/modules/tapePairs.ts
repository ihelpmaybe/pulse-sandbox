/**
 * Liquid PulseX pairs for the tape. Addresses checked against DexScreener
 * 2026-11-29 — deepest PulseX pool where this symbol is priced in USD.
 * `side` is which token of that pair we chart and price.
 */
export type TapeSide = "base" | "quote";

export type TapePair = {
  id: string;
  symbol: string;
  name: string;
  pair: string;
  /** Token we price. PLS uses WPLS. */
  token: string;
  side: TapeSide;
  /** Pool the PulseX subgraph actually indexes for hourly reserves. Trade links stay on `pair`. */
  chartPair?: string;
  /** True when `token` is token0 on the chart pool. Price is reserve1/reserve0. */
  tokenIs0: boolean;
  /** Hourly reserves are priced in WPLS. Multiply by the PLS dollar series. */
  wplsQuoted?: boolean;
  logo?: string;
};

export const TAPE_PAIRS: readonly TapePair[] = [
  {
    id: "pls",
    symbol: "PLS",
    name: "Pulse",
    pair: "0x6753560538ECa67617A9Ce605178F788bE7E524E",
    token: "0xA1077a294dDE1B09bB078844df40758a5D0f9a27",
    side: "base",
    tokenIs0: false,
    logo: "/tokens/pls.png",
  },
  {
    id: "hex",
    symbol: "HEX",
    name: "HEX",
    pair: "0x19BB45a7270177e303DEe6eAA6F5Ad700812bA98",
    chartPair: "0xf1f4ee610b2babb05c635f726ef8b0c568c8dc65",
    token: "0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39",
    side: "base",
    tokenIs0: true,
    wplsQuoted: true,
    logo: "/tokens/hex.png",
  },
  {
    id: "plsx",
    symbol: "PLSX",
    name: "PulseX",
    pair: "0x1b45b9148791d3a104184Cd5DFE5CE57193a3ee9",
    token: "0x95B303987A60C71504D99Aa1b13B4DA07b0790ab",
    side: "base",
    tokenIs0: true,
    wplsQuoted: true,
    logo: "/tokens/plsx.png",
  },
  {
    id: "inc",
    symbol: "INC",
    name: "Incentive",
    pair: "0xf808Bb6265e9Ca27002c0A04562Bf50d4FE37EAA",
    token: "0x2fa878Ab3F87CC1C9737Fc071108F904c0B0C95d",
    side: "base",
    tokenIs0: true,
    wplsQuoted: true,
    logo: "/tokens/inc.png",
  },
  {
    id: "weth",
    symbol: "WETH",
    name: "Wrapped Ether",
    pair: "0x42abdfdb63f3282033c766e72cc4810738571609",
    token: "0x02DcdD04e3F455D838cd1249292C58f3B79e3C3C",
    side: "base",
    tokenIs0: true,
    wplsQuoted: true,
  },
  {
    id: "prvx",
    symbol: "PRVX",
    name: "ProveX",
    pair: "0x7f681a5aD615238357bA148C281E2EAEfd2dE55A",
    token: "0xF6f8Db0aBa00007681F8fAF16A0FDa1c9B030b11",
    side: "base",
    tokenIs0: true,
    logo: "/tokens/prvx.png",
  },
  {
    id: "usdc",
    symbol: "USDC",
    name: "USD Coin",
    pair: "0x3225E3B0D3C6b97EC9848f7B40bb3030E5497709",
    token: "0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07",
    side: "base",
    tokenIs0: true,
    logo: "/tokens/usdc.png",
  },
  {
    id: "dai",
    symbol: "DAI",
    name: "DAI",
    pair: "0x3225E3B0D3C6b97EC9848f7B40bb3030E5497709",
    token: "0xefD766cCb38EaF1dfd701853BFCe31359239F305",
    side: "quote",
    tokenIs0: false,
    logo: "/tokens/dai.png",
  },
  {
    id: "usdt",
    symbol: "USDT",
    name: "Tether",
    pair: "0xf92322659BB23c73111df50a147b94d96e302CC1",
    token: "0x0Cb6F5a34ad42ec934882A05265A7d5F59b51A2f",
    side: "base",
    tokenIs0: true,
  },
];

export function dexScreenerPairUrl(pair: string): string {
  return `https://dexscreener.com/pulsechain/${pair}`;
}
