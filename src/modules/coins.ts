/**
 * Core Pulse coins for the sandbox — addresses from Perch pack / pulse-portfolio.
 * Logos: copied from Exodus Pulse dashboard icons (same wallet chrome family).
 */

export type CoinDef = {
  id: string;
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  /** public/tokens path */
  logo: string;
  tags?: string[];
};

export const PULSE_COINS: CoinDef[] = [
  {
    id: "pls",
    symbol: "PLS",
    name: "Pulse",
    address: "0x0000000000000000000000000000000000000000",
    decimals: 18,
    logo: "/tokens/pls.png",
    tags: ["native", "core"],
  },
  {
    id: "wpls",
    symbol: "WPLS",
    name: "Wrapped Pulse",
    address: "0xA1077a294dDE1B09bB078844df40758a5D0f9a27",
    decimals: 18,
    logo: "/tokens/wpls.svg",
    tags: ["core"],
  },
  {
    id: "hex",
    symbol: "HEX",
    name: "HEX",
    address: "0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39",
    decimals: 8,
    logo: "/tokens/hex.png",
    tags: ["core"],
  },
  {
    id: "plsx",
    symbol: "PLSX",
    name: "PulseX",
    address: "0x95B303987A60C71504D99Aa1b13B4DA07b0790ab",
    decimals: 18,
    logo: "/tokens/plsx.png",
    tags: ["core"],
  },
  {
    id: "inc",
    symbol: "INC",
    name: "Incentive",
    address: "0x2fa878Ab3F87CC1C9737Fc071108F904c0B0C95d",
    decimals: 18,
    logo: "/tokens/inc.png",
    tags: ["core"],
  },
  {
    id: "usdc-bridged",
    symbol: "eUSDC",
    name: "USD Coin (bridged from ETH)",
    address: "0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07",
    decimals: 6,
    logo: "/tokens/usdc.png",
    tags: ["bridged", "core"],
  },
  {
    id: "dai",
    symbol: "eDAI",
    name: "DAI (bridged from ETH)",
    address: "0xefD766cCb38EaF1dfd701853BFCe31359239F305",
    decimals: 18,
    logo: "/tokens/dai.png",
    tags: ["bridged"],
  },
  {
    id: "prvx",
    symbol: "PRVX",
    name: "ProveX",
    address: "0xf6f8db0aba00007681f8faf16a0fda1c9b030b11",
    decimals: 18,
    logo: "/tokens/prvx.png",
    tags: ["core"],
  },
];

export const PULSE_COINS_MODULE = {
  id: "pulse-coins",
  type: "coins" as const,
  label: "Coins",
  law: "pick core coin for the desk · DEX panels follow",
} as const;

const COINS_SELECTED_SS_KEY = "pulse-desk-coins-selected";

export function readLastCoinId(): string {
  try {
    const raw = sessionStorage.getItem(COINS_SELECTED_SS_KEY)?.trim();
    if (raw && PULSE_COINS.some((c) => c.id === raw)) return raw;
  } catch {
    /* ignore */
  }
  return PULSE_COINS[0]?.id ?? "pls";
}

export function writeLastCoinId(id: string): void {
  if (!PULSE_COINS.some((c) => c.id === id)) return;
  try {
    sessionStorage.setItem(COINS_SELECTED_SS_KEY, id);
  } catch {
    /* ignore */
  }
}
