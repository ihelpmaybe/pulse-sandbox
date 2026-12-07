import { realityForModule } from "./reality";
import { exampleDoor } from "./exampleDoor";
import { localShelfRows } from "./localShelfRows";
import { registerLocalModules } from "./localModulePermissions";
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
import { makeBubblesNode } from "../BubblesNode";
import { BUBBLES_MODULE } from "./bubbles";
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
import { makeResearchNode } from "../ResearchNode";
import { WALLET_WATCH_MODULE } from "./wallet-watch";
import { TREZOR_FROM_ID, TREZOR_TO_ID } from "./trezor-hop";
import { WALLET_SEND_ID, WALLET_SEND_MODULE } from "./wallet-send";
import { TX_HISTORY_ID, TX_HISTORY_MODULE } from "./tx-history";
import { DESK_REACH_MODULE } from "./desk-reach";
import { RESEARCH_MODULE } from "./research";
import { MODULE_REGISTRY_BUY } from "./registryShelfBuy";
import { MODULE_REGISTRY_EXTRAS } from "./registryShelfExtras";
import type { ModuleDef, ShelfModuleRow } from "./registryTypes";

const rows: ShelfModuleRow[] = [
  {
    id: "network-pulsechain",
    kind: "network",
    group: "network",
    label: "PulseChain",
    locked: true,
    canSign: true,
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
    multiChainRoadmapReason: "Consider another chain when a bridge route needs an endpoint there. The current route connects Ethereum and PulseChain.",
    locked: false,
    canSign: true,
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
    notes: "Read-only pair charts · DexScreener",
    make: (p) => makeTapeNode(p),
  },
  {
    id: BUBBLES_MODULE.id,
    kind: "bubbles",
    label: BUBBLES_MODULE.label,
    locked: false,
    canSign: false,
    group: "plan",
    subgroup: "reference",
    notes: "Read-only pool data · market cap, 24h change and volume",
    make: (p) => makeBubblesNode(p),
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
    id: "pulse-portfolio",
    kind: "portfolio",
    label: "My bag",
    locked: false,
    canSign: true,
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
    notes: "Watch balances for any address · review transfers and approvals with the desk signer",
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
    id: POWERCITY_MODULE.id,
    kind: "powercity",
    label: POWERCITY_MODULE.label,
    locked: false,
    canSign: true,
    group: "earn",
    subgroup: "lend",
    notes: POWERCITY_MODULE.notes,
    make: (p) => makePowercityNode(p),
  },  {
    id: PHUX_MODULE.id,
    protocol: PHUX_MODULE.protocol,
    contracts: PHUX_MODULE.contracts,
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
    subgroup: "perp",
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
    notes: "Opens the local Perch app with the selected desk address",
    make: (p) => makePerchNode(p),
  },
  {
    id: "trade-pulsex",
    kind: "trade",
    label: "PulseX V2",
    locked: false,
    canSign: true,
    group: "trade",
    subgroup: "dex",
    notes:
      "V2 Router02 quotes · preview and sign exact-input or exact-output · V1 is atlas link only",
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
    label: "PulseX LP V2",
    locked: false,
    canSign: true,
    group: "trade",
    subgroup: "lp",
    notes: "V2 Router02 addLiquidityETH · separate from swap · not V1 pools",
    make: (p) => makePulseXLpNode(p),
  },
  {
    id: "trade-9mm",
    kind: "trade",
    label: "9mm",
    locked: false,
    canSign: true,
    group: "trade",
    subgroup: "dex",
    notes: "V2 and V3 quotes · preview and sign swaps on the desk",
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
    notes: "Compare routes locally using fee estimates and matching desk quotes",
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
    notes: "Compare route fees using planning inputs and saved quotes from desk modules",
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
    notes:
      "mini RPC · mode local|hosted on card · probe line on face · never auto-starts",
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
    notes: "Check HTTP reachability, response time and rate limits for desk endpoints",
    make: (p) => makeDeskReachNode(p),
  },
  {
    id: RESEARCH_MODULE.id,
    kind: "research",
    label: RESEARCH_MODULE.label,
    locked: false,
    canSign: false,
    researchExtra: true,
    group: "plan",
    subgroup: "reference",
    notes: "Loopback research worker tables · soft-off when down · never signs",
    make: (p) => makeResearchNode(p),
  },
  ...MODULE_REGISTRY_BUY,
  exampleDoor("entry-module-example", "Example module"),
  ...MODULE_REGISTRY_EXTRAS,
];
export const MODULE_REGISTRY: ModuleDef[] = registerLocalModules(rows, localShelfRows).map(row => ({
  ...row,
  get reality() {
    return realityForModule(row.id);
  },
}));
