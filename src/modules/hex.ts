/**
 * HEX front — desk module. Reads + in-desk stakeStart/End clear-sign;
 * price chart = HexChartPanel (hexchart.com / CoinTrader UDF) · DexScreener for pairs.
 */

import { HEX_TOKEN } from "../chain/hexGlobal";

export const HEX_MODULE = {
  id: "pulse-hex",
  type: "hex" as const,
  label: "HEX",
  law: "live · in-desk stakeStart / stakeEnd · clear-sign · not bookmarks",
} as const;

export const HEX_COIN = {
  id: "hex",
  symbol: "HEX",
  name: "HEX",
  address: HEX_TOKEN,
  decimals: 8,
  logo: "/tokens/hex.png",
} as const;

