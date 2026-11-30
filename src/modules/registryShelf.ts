/**
 * Shelf module definitions — one row per droppable desk module.
 */
import { makePulseNetworkNode } from "../NetworkNode";
import { makeEthNetworkNode } from "../EthNetworkNode";
import { ETH_NETWORK_ID, ETH_NETWORK_MODULE } from "./ethereum-network";
import { makeExplorerNode } from "../ExplorerNode";
import { makeBridgeNode } from "../BridgeNode";
import { makeCoinsNode } from "../CoinsNode";
import { makeTapeNode } from "../TapeNode";
import { makeGridBotNode } from "../GridBotNode";
import { GRID_BOT_MODULE } from "./grid-bot";
import { makeHoodiSwapNode } from "../HoodiSwapNode";
import { HOODI_SWAP_MODULE } from "./hoodi-swap";
import { makeTestMarketNode } from "../TestMarketNode";
import { TEST_MARKET_MODULE } from "./test-market";
import { makeHexNode } from "../HexNode";
import { makePortfolioNode } from "../PortfolioNode";
import { HEX_MODULE } from "./hex";
import { makePerchNode } from "../PerchNode";
import {
  makeNineMmNode,
  makePiteasNode,
  makePulseXNode,
} from "../TradeNode";
import { makePulseXLpNode } from "../PulseXLpNode";
import { makeLiquidLoansNode } from "../LiquidLoansNode";
import { makePhiatNode } from "../PhiatNode";
import { makeHedronNode } from "../HedronNode";
import { makeIcosaNode } from "../IcosaNode";
import { makeMaximusNode } from "../MaximusNode";
import { makePhuxNode } from "../PhuxNode";
import { makePhameNode } from "../PhameNode";
import { makePowercityNode } from "../PowercityNode";
import { LIQUID_LOANS_MODULE } from "./liquidLoans";
import { PHIAT_MODULE } from "./phiat";
import { HEDRON_MODULE } from "./hedron";
import { ICOSA_MODULE } from "./icosa";
import { MAXIMUS_MODULE } from "./maximus";
import { PHUX_MODULE } from "./phux";
import { PHAME_MODULE } from "./phame";
import { POWERCITY_MODULE } from "./powercity";
import { makeRouteOptNode } from "../RouteOptNode";
import { makeFeeMapNode } from "../FeeMapNode";
import { makeEcosystemStatsNode } from "../EcosystemStatsNode";
import { ECOSYSTEM_STATS_MODULE } from "./ecosystem-stats";
import { makeLiteRpcNode } from "../LiteRpcNode";
import { LITE_RPC_MODULE, LITE_RPC_NODE_ID } from "./lite-rpc";
import { makeOnrampNode } from "../OnrampNode";
import { makeCoastNode } from "../CoastNode";
import { makeKrakenNode } from "../KrakenNode";
import { makeLibertyNode } from "../LibertyNode";
import { COAST_MODULE } from "./coast";
import { KRAKEN_MODULE } from "./kraken";
import { LIBERTY_MODULE } from "./liberty";
import { makeWalletWatchNode } from "../WalletWatchNode";
import { makeRevokeNode } from "../RevokeNode";
import { REVOKE_MODULE } from "./revoke";
import {
  makeTrezorFromNode,
  makeTrezorToNode,
} from "../TrezorHopNode";
import { makeWalletSendNode } from "../WalletSendNode";
import { makeTxHistoryNode } from "../TxHistoryNode";
import { makeDeskReachNode } from "../DeskReachNode";
import { WALLET_WATCH_MODULE } from "./wallet-watch";
import { TREZOR_FROM_ID, TREZOR_TO_ID } from "./trezor-hop";
import { WALLET_SEND_ID, WALLET_SEND_MODULE } from "./wallet-send";
import { TX_HISTORY_ID, TX_HISTORY_MODULE } from "./tx-history";
import { DESK_REACH_MODULE } from "./desk-reach";
import { MODULE_REGISTRY_EXTRAS } from "./registryShelfExtras";
import type { ModuleDef } from "./registryTypes";

export const MODULE_REGISTRY: ModuleDef[] = [
  {
    id: "network-pulsechain",
    kind: "network",
    label: "PulseChain",
    locked: true,
    canSign: false,
    notes: "chainId 369 · Pulse RPC · always on",
    make: (p) => makePulseNetworkNode(p),
  },
  {
    id: ETH_NETWORK_ID,
    kind: "network-eth",
    label: ETH_NETWORK_MODULE.label,
    locked: false,
    canSign: false,
    group: "network",
    subgroup: "chain",
    notes: "ETH RPC · Coinbase → Omni → Pulse corridor hop",
    make: (p) => makeEthNetworkNode(p),
  },
  {
    id: "pulse-explorer",
    kind: "explorer",
    label: "PulseScan",
    locked: false,
    canSign: false,
    group: "plan",
    subgroup: "scan",
    notes: "scan.pulsechain.com",
    make: (p) => makeExplorerNode(p),
  },
  {
    id: "pulse-bridge",
    kind: "bridge",
    label: "Official Bridge",
    locked: false,
    canSign: false,
    group: "bridge",
    subgroup: "bridge",
    notes: "official OmniBridge · ETH ↔ Pulse · after CEX buy · fee pack",
    make: (p) => makeBridgeNode(p),
  },
  {
    id: "pulse-coins",
    kind: "coins",
    label: "Coins",
    locked: false,
    canSign: false,
    group: "plan",
    subgroup: "reference",
    notes: "core logos + addresses",
    make: (p) => makeCoinsNode(p),
  },
  {
    id: "pulse-tape",
    kind: "tape",
    label: "Tape",
    locked: false,
    canSign: false,
    group: "trade",
    subgroup: "dex",
    notes: "main pairs · line or candles · DexScreener",
    make: (p) => makeTapeNode(p),
  },
  {
    id: GRID_BOT_MODULE.id,
    kind: "grid-bot",
    label: GRID_BOT_MODULE.label,
    locked: false,
    canSign: false,
    group: "trade",
    subgroup: "dex",
    notes: "local grid plan · no key · does not send",
    make: (p) => makeGridBotNode(p),
  },
  {
    id: HEX_MODULE.id,
    kind: "hex",
    label: HEX_MODULE.label,
    locked: false,
    canSign: true,
    group: "earn",
    subgroup: "stake",
    notes: "pHEX · stakeStart/End in-desk · clear-sign",
    make: (p) => makeHexNode(p),
  },
  {
    id: "pulse-portfolio",
    kind: "portfolio",
    label: "My bag",
    locked: false,
    canSign: false,
    group: "plan",
    subgroup: "bag",
    notes: "your bag via Ours · Load/Refresh · peers optional",
    make: (p) => makePortfolioNode(p),
  },
  {
    id: WALLET_WATCH_MODULE.id,
    kind: "wallet-watch",
    label: WALLET_WATCH_MODULE.label,
    locked: false,
    canSign: true,
    group: "wallet",
    subgroup: "watch",
    notes: "live bag · send/approve/wrap clear-sign · RPC + scan",
    make: (p) => makeWalletWatchNode(p),
  },
  {
    id: REVOKE_MODULE.id,
    kind: "revoke",
    label: REVOKE_MODULE.label,
    locked: false,
    canSign: true,
    group: "plan",
    subgroup: "safety",
    notes: "PulseX + 9mm allowances · clear-sign · full history on revoke.cash and pulserevoke",
    make: (p) => makeRevokeNode(p),
  },
  {
    id: TREZOR_FROM_ID,
    kind: "trezor-hop",
    label: "Trezor (from)",
    locked: false,
    canSign: true,
    group: "wallet",
    subgroup: "move",
    notes: "sending device · wallet→wallet map",
    make: (p) => makeTrezorFromNode(p),
  },
  {
    id: WALLET_SEND_ID,
    kind: "wallet-send",
    label: WALLET_SEND_MODULE.label,
    locked: false,
    canSign: true,
    group: "wallet",
    subgroup: "move",
    notes: "Trezor → receive address · clear-sign",
    requires: [TREZOR_FROM_ID, TREZOR_TO_ID],
    make: (p) => makeWalletSendNode(p),
  },
  {
    id: TREZOR_TO_ID,
    kind: "trezor-hop",
    label: "Receive",
    locked: false,
    canSign: false,
    group: "wallet",
    subgroup: "move",
    notes: "destination 0x · address only",
    make: (p) => makeTrezorToNode(p),
  },
  {
    id: TX_HISTORY_ID,
    kind: "tx-history",
    label: TX_HISTORY_MODULE.label,
    locked: false,
    canSign: false,
    group: "wallet",
    subgroup: "watch",
    notes: "retired — use topbar History",
    shelfHide: true,
    make: (p) => makeTxHistoryNode(p),
  },
  {
    id: LIQUID_LOANS_MODULE.id,
    kind: "liquid-loans",
    label: LIQUID_LOANS_MODULE.label,
    locked: false,
    canSign: true,
    group: "earn",
    subgroup: "lend",
    notes: LIQUID_LOANS_MODULE.notes,
    make: (p) => makeLiquidLoansNode(p),
  },
  {
    id: PHIAT_MODULE.id,
    kind: "phiat",
    label: PHIAT_MODULE.label,
    locked: false,
    canSign: true,
    group: "earn",
    subgroup: "lend",
    notes: PHIAT_MODULE.notes,
    make: (p) => makePhiatNode(p),
  },
  {
    id: HEDRON_MODULE.id,
    kind: "hedron",
    label: HEDRON_MODULE.label,
    locked: false,
    canSign: true,
    group: "earn",
    subgroup: "stake",
    notes: HEDRON_MODULE.notes,
    make: (p) => makeHedronNode(p),
  },
  {
    id: ICOSA_MODULE.id,
    kind: "icosa",
    label: ICOSA_MODULE.label,
    locked: false,
    canSign: true,
    group: "earn",
    subgroup: "stake",
    notes: ICOSA_MODULE.notes,
    make: (p) => makeIcosaNode(p),
  },
  {
    id: POWERCITY_MODULE.id,
    kind: "powercity",
    label: POWERCITY_MODULE.label,
    locked: false,
    canSign: true,
    group: "earn",
    subgroup: "lend",
    notes: POWERCITY_MODULE.notes,
    make: (p) => makePowercityNode(p),
  },
  {
    id: MAXIMUS_MODULE.id,
    kind: "maximus",
    label: MAXIMUS_MODULE.label,
    locked: false,
    canSign: true,
    group: "earn",
    subgroup: "stake",
    notes: MAXIMUS_MODULE.notes,
    make: (p) => makeMaximusNode(p),
  },
  {
    id: PHUX_MODULE.id,
    kind: "phux",
    label: PHUX_MODULE.label,
    locked: false,
    canSign: true,
    group: "trade",
    subgroup: "dex",
    notes: PHUX_MODULE.notes,
    make: (p) => makePhuxNode(p),
  },
  {
    id: PHAME_MODULE.id,
    kind: "phame",
    label: PHAME_MODULE.label,
    locked: false,
    canSign: true,
    group: "trade",
    subgroup: "dex",
    notes: PHAME_MODULE.notes,
    make: (p) => makePhameNode(p),
  },
  {
    id: "pulse-perch",
    kind: "perch",
    label: "Pulse Perch",
    locked: false,
    canSign: false,
    group: "wallet",
    subgroup: "reference",
    notes: "product ref · Suite is Trezor Suite / Wallet tiles",
    make: (p) => makePerchNode(p),
  },
  {
    id: "trade-pulsex",
    kind: "trade",
    label: "PulseX",
    locked: false,
    canSign: false,
    group: "trade",
    subgroup: "dex",
    notes: "Router02 · hot: eUSDC↔pHEX · eUSDC↔PRVX direct · Connect",
    make: (p) => makePulseXNode(p),
  },
  {
    id: HOODI_SWAP_MODULE.id,
    kind: "hoodi-swap",
    label: HOODI_SWAP_MODULE.label,
    locked: false,
    canSign: true,
    group: "trade",
    subgroup: "dex",
    notes: "Hoodi only · wrap ETH to WETH · vault shares · no ETH pool",
    make: (p) => makeHoodiSwapNode(p),
  },
  {
    id: TEST_MARKET_MODULE.id,
    kind: "test-market",
    label: TEST_MARKET_MODULE.label,
    locked: false,
    canSign: true,
    group: "trade",
    subgroup: "dex",
    notes: "Pulse testnet · deploy SAND · PulseX pool · buy and sell",
    make: (p) => makeTestMarketNode(p),
  },
  {
    id: "trade-pulsex-lp",
    kind: "pulsex-lp",
    label: "PulseX LP",
    locked: false,
    canSign: true,
    group: "trade",
    subgroup: "lp",
    notes: "addLiquidityETH · separate from swap",
    make: (p) => makePulseXLpNode(p),
  },
  {
    id: "trade-9mm",
    kind: "trade",
    label: "9mm",
    locked: false,
    canSign: false,
    group: "trade",
    subgroup: "agg",
    notes: "quote on desk · Open swap/LP/PulseLimit · no homemade limit engine",
    make: (p) => makeNineMmNode(p),
  },
  {
    id: "trade-piteas",
    kind: "trade",
    label: "Piteas",
    locked: false,
    canSign: true,
    group: "trade",
    subgroup: "agg",
    notes: "in-module quote + device (Connect) swap",
    make: (p) => makePiteasNode(p),
  },
  {
    id: "route-opt-main",
    kind: "route-opt",
    label: "Route optimizer",
    locked: false,
    canSign: false,
    group: "plan",
    subgroup: "fees",
    notes: "compare buy paths already on the desk",
    make: (p) => makeRouteOptNode(p),
  },
  {
    id: "fee-map-main",
    kind: "fee-map",
    label: "Fee Map",
    locked: false,
    canSign: false,
    group: "plan",
    subgroup: "fees",
    notes: "fee tally for the doors on the map",
    make: (p) => makeFeeMapNode(p),
  },
  {
    id: ECOSYSTEM_STATS_MODULE.id,
    kind: "ecosystem-stats",
    label: ECOSYSTEM_STATS_MODULE.label,
    locked: false,
    canSign: false,
    group: "plan",
    subgroup: "bag",
    notes: "Pulse TVL · core Dex pairs · advisory",
    make: (p) => makeEcosystemStatsNode(p),
  },
  {
    id: LITE_RPC_NODE_ID,
    kind: "lite-rpc",
    label: LITE_RPC_MODULE.label,
    locked: false,
    canSign: false,
    group: "network",
    subgroup: "rpc",
    notes: "noted mini RPC · own box · not a public endpoint peer",
    make: (p) => makeLiteRpcNode(p),
  },
  {
    id: DESK_REACH_MODULE.id,
    kind: "desk-reach",
    label: DESK_REACH_MODULE.label,
    locked: false,
    canSign: false,
    group: "network",
    subgroup: "rpc",
    notes: "probe origins · live vs door vs local",
    make: (p) => makeDeskReachNode(p),
  },
  {
    id: "onramp-coinbase",
    kind: "onramp",
    label: "Coinbase",
    locked: false,
    canSign: false,
    group: "buy",
    subgroup: "cex",
    notes: "CEX class · fiat → ETH → Omni → Pulse · fee pack manual",
    make: (p) => makeOnrampNode(p),
  },
  {
    id: LIBERTY_MODULE.id,
    kind: "liberty",
    label: LIBERTY_MODULE.label,
    locked: false,
    canSign: false,
    group: "bridge",
    subgroup: "bridge",
    notes: "live V3 quote API · fee pack · open site",
    make: (p) => makeLibertyNode(p),
  },
  {
    id: COAST_MODULE.id,
    kind: "coast",
    label: COAST_MODULE.label,
    locked: false,
    canSign: false,
    group: "buy",
    subgroup: "fiat",
    notes: "Pulse-native · US bank Buy · ~1% · no ETH hop",
    make: (p) => makeCoastNode(p),
  },
  {
    id: KRAKEN_MODULE.id,
    kind: "kraken",
    label: KRAKEN_MODULE.label,
    locked: false,
    canSign: false,
    group: "buy",
    subgroup: "cex",
    notes: "CEX · ETH RPC → Omni → Pulse · guessed fees",
    make: (p) => makeKrakenNode(p),
  },
  ...MODULE_REGISTRY_EXTRAS,
];