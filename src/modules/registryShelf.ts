/**
 * Shelf module definitions — one row per droppable desk module.
 */
import { realityForModule } from "./reality";
import { exampleDoor } from "./exampleDoor";
import { localShelfRows } from "./localShelfRows";
import { registerLocalModules } from "./localModulePermissions";
import { MODULE_REGISTRY_BUY } from "./registryShelfBuy";
import { MODULE_REGISTRY_EXTRAS } from "./registryShelfExtras";
import {
  BUBBLES_MODULE, DESK_REACH_MODULE, ECOSYSTEM_STATS_MODULE, ETH_NETWORK_ID, ETH_NETWORK_MODULE,
  GRID_BOT_MODULE, HEX_MODULE, HEDRON_MODULE, ICOSA_MODULE, MAXIMUS_MODULE, HOODI_SWAP_MODULE,
  LIQUID_LOANS_MODULE, LITE_RPC_MODULE, LITE_RPC_NODE_ID, PHAME_MODULE, PHIAT_MODULE, PHUX_MODULE,
  POWERCITY_MODULE, RESEARCH_MODULE, REVOKE_MODULE, TEST_MARKET_MODULE, TREZOR_FROM_ID, TREZOR_TO_ID,
  TX_HISTORY_ID, TX_HISTORY_MODULE, WALLET_SEND_ID, WALLET_SEND_MODULE, WALLET_WATCH_MODULE,
  makeBridgeNode, makeBubblesNode, makeCoinsNode, makeDeskReachNode, makeEcosystemStatsNode,
  makeEthNetworkNode, makeExplorerNode, makeFeeMapNode, makeGridBotNode, makeHedronNode,
  makeHexNode, makeHoodiSwapNode, makeIcosaNode, makeLiquidLoansNode, makeLiteRpcNode,
  makeMaximusNode, makeNineMmNode, makePerchNode, makePhameNode, makePhiatNode, makePhuxNode,
  makePiteasNode, makePortfolioNode, makePowercityNode, makePulseNetworkNode, makePulseXLpNode,
  makePulseXNode, makeResearchNode, makeRevokeNode, makeRouteOptNode, makeTapeNode,
  makeTestMarketNode, makeTrezorFromNode, makeTrezorToNode, makeTxHistoryNode, makeWalletSendNode,
  makeWalletWatchNode, shelfRow,
} from "./registryShelfNodes";
import type { ModuleDef, ShelfModuleRow } from "./registryTypes";

const rows: ShelfModuleRow[] = [
  shelfRow({
    id: "network-pulsechain",
    kind: "network", group: "network", label: "PulseChain", locked: true, canSign: true,
    notes: "chainId 369 · Pulse RPC · always on",
    make: (p) => makePulseNetworkNode(p),
  }),
  shelfRow({
    id: ETH_NETWORK_ID,
    kind: "network-eth", label: ETH_NETWORK_MODULE.label, canSign: false,
    group: "network", subgroup: "chain",
    notes: "ETH RPC · Coinbase → Omni → Pulse corridor hop",
    make: (p) => makeEthNetworkNode(p),
  }),
  shelfRow({
    id: "pulse-explorer",
    kind: "explorer", label: "PulseScan", canSign: false,
    group: "plan", subgroup: "scan", notes: "scan.pulsechain.com",
    make: (p) => makeExplorerNode(p),
  }),
  shelfRow({
    id: "pulse-bridge",
    kind: "bridge", label: "Official Bridge", canSign: true,
    multiChainRoadmapReason: "Consider another chain when a bridge route needs an endpoint there. The current route connects Ethereum and PulseChain.",
    group: "bridge", subgroup: "bridge",
    notes: "official OmniBridge · ETH ↔ Pulse · after CEX buy · fee pack",
    make: (p) => makeBridgeNode(p),
  }),
  shelfRow({
    id: "pulse-coins",
    kind: "coins", label: "Coins", canSign: false,
    group: "plan", subgroup: "reference", notes: "core logos + addresses",
    make: (p) => makeCoinsNode(p),
  }),
  shelfRow({
    id: "pulse-tape",
    kind: "tape", label: "Tape", canSign: false,
    group: "trade", subgroup: "dex", notes: "Read-only pair charts · DexScreener",
    make: (p) => makeTapeNode(p),
  }),
  shelfRow({
    id: BUBBLES_MODULE.id,
    kind: "bubbles", label: BUBBLES_MODULE.label, canSign: false,
    group: "plan", subgroup: "reference",
    notes: "Read-only pool data · market cap, 24h change and volume",
    make: (p) => makeBubblesNode(p),
  }),
  shelfRow({
    id: GRID_BOT_MODULE.id,
    kind: "grid-bot", label: GRID_BOT_MODULE.label, canSign: false,
    group: "trade", subgroup: "dex", notes: "local grid plan · no key · does not send",
    make: (p) => makeGridBotNode(p),
  }),
  shelfRow({
    id: HEX_MODULE.id,
    kind: "hex", label: HEX_MODULE.label, canSign: true,
    group: "earn", subgroup: "stake", notes: "pHEX · stakeStart/End in-desk · clear-sign",
    make: (p) => makeHexNode(p),
  }),
  shelfRow({
    id: HEDRON_MODULE.id,
    kind: "hedron", label: HEDRON_MODULE.label, canSign: true,
    group: "earn", subgroup: "stake", notes: HEDRON_MODULE.notes,
    make: (p) => makeHedronNode(p),
  }),
  shelfRow({
    id: ICOSA_MODULE.id,
    kind: "icosa", label: ICOSA_MODULE.label, canSign: true,
    group: "earn", subgroup: "stake", notes: ICOSA_MODULE.notes,
    make: (p) => makeIcosaNode(p),
  }),
  shelfRow({
    id: MAXIMUS_MODULE.id,
    kind: "maximus", label: MAXIMUS_MODULE.label, canSign: true,
    group: "earn", subgroup: "stake", notes: MAXIMUS_MODULE.notes,
    make: (p) => makeMaximusNode(p),
  }),
  shelfRow({
    id: "pulse-portfolio",
    kind: "portfolio", label: "My bag", canSign: true,
    group: "plan", subgroup: "bag",
    notes: "your bag via Ours · Load/Refresh · peers optional",
    make: (p) => makePortfolioNode(p),
  }),
  shelfRow({
    id: WALLET_WATCH_MODULE.id,
    kind: "wallet-watch", label: WALLET_WATCH_MODULE.label, canSign: true,
    group: "wallet", subgroup: "watch",
    notes: "Watch balances for any address · review transfers and approvals with the desk signer",
    make: (p) => makeWalletWatchNode(p),
  }),
  shelfRow({
    id: REVOKE_MODULE.id,
    kind: "revoke", label: REVOKE_MODULE.label, canSign: true,
    group: "plan", subgroup: "safety",
    notes: "PulseX + 9mm allowances · clear-sign · full history on revoke.cash and pulserevoke",
    make: (p) => makeRevokeNode(p),
  }),
  shelfRow({
    id: TREZOR_FROM_ID,
    kind: "trezor-hop", label: "Trezor (from)", canSign: true,
    group: "wallet", subgroup: "move", notes: "sending device · wallet→wallet map",
    make: (p) => makeTrezorFromNode(p),
  }),
  shelfRow({
    id: WALLET_SEND_ID,
    kind: "wallet-send", label: WALLET_SEND_MODULE.label, canSign: true,
    group: "wallet", subgroup: "move", notes: "Trezor → receive address · clear-sign",
    requires: [TREZOR_FROM_ID, TREZOR_TO_ID],
    make: (p) => makeWalletSendNode(p),
  }),
  shelfRow({
    id: TREZOR_TO_ID,
    kind: "trezor-hop", label: "Receive", canSign: false,
    group: "wallet", subgroup: "move", notes: "destination 0x · address only",
    make: (p) => makeTrezorToNode(p),
  }),
  shelfRow({
    id: TX_HISTORY_ID,
    kind: "tx-history", label: TX_HISTORY_MODULE.label, canSign: false,
    group: "wallet", subgroup: "watch", notes: "retired — use topbar History",
    shelfHide: true,
    make: (p) => makeTxHistoryNode(p),
  }),
  shelfRow({
    id: LIQUID_LOANS_MODULE.id,
    kind: "liquid-loans", label: LIQUID_LOANS_MODULE.label, canSign: true,
    group: "earn", subgroup: "lend", notes: LIQUID_LOANS_MODULE.notes,
    make: (p) => makeLiquidLoansNode(p),
  }),
  shelfRow({
    id: PHIAT_MODULE.id,
    kind: "phiat", label: PHIAT_MODULE.label, canSign: true,
    group: "earn", subgroup: "lend", notes: PHIAT_MODULE.notes,
    make: (p) => makePhiatNode(p),
  }),
  shelfRow({
    id: POWERCITY_MODULE.id,
    kind: "powercity", label: POWERCITY_MODULE.label, canSign: true,
    group: "earn", subgroup: "lend", notes: POWERCITY_MODULE.notes,
    make: (p) => makePowercityNode(p),
  }),
  shelfRow({
    id: PHUX_MODULE.id,
    protocol: PHUX_MODULE.protocol, contracts: PHUX_MODULE.contracts,
    kind: "phux", label: PHUX_MODULE.label, canSign: true,
    group: "trade", subgroup: "dex", notes: PHUX_MODULE.notes,
    make: (p) => makePhuxNode(p),
  }),
  shelfRow({
    id: PHAME_MODULE.id,
    kind: "phame", label: PHAME_MODULE.label, canSign: true,
    group: "trade", subgroup: "perp", notes: PHAME_MODULE.notes,
    make: (p) => makePhameNode(p),
  }),
  shelfRow({
    id: "pulse-perch",
    kind: "perch", label: "Pulse Perch", canSign: false,
    group: "wallet", subgroup: "watch",
    notes: "Opens the local Perch app with the selected desk address",
    make: (p) => makePerchNode(p),
  }),
  shelfRow({
    id: "trade-pulsex",
    kind: "trade", label: "PulseX V2", canSign: true,
    group: "trade", subgroup: "dex",
    notes: "V2 Router02 quotes · preview and sign exact-input or exact-output · V1 is atlas link only",
    make: (p) => makePulseXNode(p),
  }),
  shelfRow({
    id: HOODI_SWAP_MODULE.id,
    kind: "hoodi-swap", label: HOODI_SWAP_MODULE.label, canSign: true,
    group: "trade", subgroup: "dex",
    notes: "Hoodi only · wrap ETH to WETH · vault shares · no ETH pool",
    make: (p) => makeHoodiSwapNode(p),
  }),
  shelfRow({
    id: TEST_MARKET_MODULE.id,
    kind: "test-market", label: TEST_MARKET_MODULE.label, canSign: true,
    group: "trade", subgroup: "dex",
    notes: "Pulse testnet · deploy SAND · PulseX pool · buy and sell",
    make: (p) => makeTestMarketNode(p),
  }),
  shelfRow({
    id: "trade-pulsex-lp",
    kind: "pulsex-lp", label: "PulseX LP V2", canSign: true,
    group: "trade", subgroup: "lp",
    notes: "V2 Router02 addLiquidityETH · separate from swap · not V1 pools",
    make: (p) => makePulseXLpNode(p),
  }),
  shelfRow({
    id: "trade-9mm",
    kind: "trade", label: "9mm", canSign: true,
    group: "trade", subgroup: "dex",
    notes: "V2 and V3 quotes · preview and sign swaps on the desk",
    make: (p) => makeNineMmNode(p),
  }),
  shelfRow({
    id: "trade-piteas",
    kind: "trade", label: "Piteas", canSign: true,
    group: "trade", subgroup: "agg",
    notes: "in-module quote + device (Connect) swap",
    make: (p) => makePiteasNode(p),
  }),
  shelfRow({
    id: "route-opt-main",
    kind: "route-opt", label: "Route optimizer", canSign: false,
    group: "plan", subgroup: "fees",
    notes: "Compare routes locally using fee estimates and matching desk quotes",
    make: (p) => makeRouteOptNode(p),
  }),
  shelfRow({
    id: "fee-map-main",
    kind: "fee-map", label: "Fee Map", canSign: false,
    group: "plan", subgroup: "fees",
    notes: "Compare route fees using planning inputs and saved quotes from desk modules",
    make: (p) => makeFeeMapNode(p),
  }),
  shelfRow({
    id: ECOSYSTEM_STATS_MODULE.id,
    kind: "ecosystem-stats", label: ECOSYSTEM_STATS_MODULE.label, canSign: false,
    group: "plan", subgroup: "bag", notes: "Pulse TVL · core Dex pairs · advisory",
    make: (p) => makeEcosystemStatsNode(p),
  }),
  shelfRow({
    id: LITE_RPC_NODE_ID,
    kind: "lite-rpc", label: LITE_RPC_MODULE.label, canSign: false,
    group: "network", subgroup: "rpc",
    notes: "mini RPC · mode local|hosted on card · probe line on face · never auto-starts",
    make: (p) => makeLiteRpcNode(p),
  }),
  shelfRow({
    id: DESK_REACH_MODULE.id,
    kind: "desk-reach", label: DESK_REACH_MODULE.label, canSign: false,
    group: "network", subgroup: "rpc",
    notes: "Check HTTP reachability, response time and rate limits for desk endpoints",
    make: (p) => makeDeskReachNode(p),
  }),
  shelfRow({
    id: RESEARCH_MODULE.id,
    kind: "research", label: RESEARCH_MODULE.label, canSign: false,
    researchExtra: true, group: "plan", subgroup: "reference",
    notes: "Loopback research worker tables · soft-off when down · never signs",
    make: (p) => makeResearchNode(p),
  }),
  ...MODULE_REGISTRY_BUY,
  exampleDoor("entry-module-example", "Example module"),
  ...MODULE_REGISTRY_EXTRAS,
];

export const MODULE_REGISTRY: ModuleDef[] = registerLocalModules(rows, localShelfRows).map((row) => ({
  ...row,
  get reality() {
    return realityForModule(row.id);
  },
}));
