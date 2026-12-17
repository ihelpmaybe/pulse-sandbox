/**
 * Node factories, module descriptors, and row builder shared by registryShelf.
 */
import type { ShelfModuleRow } from "./registryTypes";

export { makePulseNetworkNode } from "../NetworkNode";
export { makeEthNetworkNode } from "../EthNetworkNode";
export { ETH_NETWORK_ID, ETH_NETWORK_MODULE } from "./ethereum-network";
export { makeExplorerNode } from "../ExplorerNode";
export { makeBridgeNode } from "../BridgeNode";
export { makeCoinsNode } from "../CoinsNode";
export { makeTapeNode } from "../TapeNode";
export { makeBubblesNode } from "../BubblesNode";
export { BUBBLES_MODULE } from "./bubbles";
export { makeGridBotNode } from "../GridBotNode";
export { GRID_BOT_MODULE } from "./grid-bot";
export { makeHoodiSwapNode } from "../HoodiSwapNode";
export { HOODI_SWAP_MODULE } from "./hoodi-swap";
export { makeTestMarketNode } from "../TestMarketNode";
export { TEST_MARKET_MODULE } from "./test-market";
export { makeHexNode } from "../HexNode";
export { makePortfolioNode } from "../PortfolioNode";
export { HEX_MODULE } from "./hex";
export { makePerchNode } from "../PerchNode";
export { makeNineMmNode, makePiteasNode, makePulseXNode } from "../TradeNode";
export { makePulseXLpNode } from "../PulseXLpNode";
export { makeLiquidLoansNode } from "../LiquidLoansNode";
export { makePhiatNode } from "../PhiatNode";
export { makeHedronNode } from "../HedronNode";
export { makeIcosaNode } from "../IcosaNode";
export { makeMaximusNode } from "../MaximusNode";
export { makePhuxNode } from "../PhuxNode";
export { makePhameNode } from "../PhameNode";
export { makePowercityNode } from "../PowercityNode";
export { LIQUID_LOANS_MODULE } from "./liquidLoans";
export { PHIAT_MODULE } from "./phiat";
export { HEDRON_MODULE } from "./hedron";
export { ICOSA_MODULE } from "./icosa";
export { MAXIMUS_MODULE } from "./maximus";
export { PHUX_MODULE } from "./phux";
export { PHAME_MODULE } from "./phame";
export { POWERCITY_MODULE } from "./powercity";
export { makeRouteOptNode } from "../RouteOptNode";
export { makeFeeMapNode } from "../FeeMapNode";
export { makeEcosystemStatsNode } from "../EcosystemStatsNode";
export { ECOSYSTEM_STATS_MODULE } from "./ecosystem-stats";
export { makeLiteRpcNode } from "../LiteRpcNode";
export { LITE_RPC_MODULE, LITE_RPC_NODE_ID } from "./lite-rpc";
export { makeWalletWatchNode } from "../WalletWatchNode";
export { makeRevokeNode } from "../RevokeNode";
export { REVOKE_MODULE } from "./revoke";
export { makeTrezorFromNode, makeTrezorToNode } from "../TrezorHopNode";
export { makeWalletSendNode } from "../WalletSendNode";
export { makeTxHistoryNode } from "../TxHistoryNode";
export { makeDeskReachNode } from "../DeskReachNode";
export { makeResearchNode } from "../ResearchNode";
export { WALLET_WATCH_MODULE } from "./wallet-watch";
export { TREZOR_FROM_ID, TREZOR_TO_ID } from "./trezor-hop";
export { WALLET_SEND_ID, WALLET_SEND_MODULE } from "./wallet-send";
export { TX_HISTORY_ID, TX_HISTORY_MODULE } from "./tx-history";
export { DESK_REACH_MODULE } from "./desk-reach";
export { RESEARCH_MODULE } from "./research";

type ShelfRowSpec = Omit<ShelfModuleRow, "locked"> & { locked?: boolean };

/** Build a shelf module row with locked defaulting to false. */
export function shelfRow(spec: ShelfRowSpec): ShelfModuleRow {
  return { locked: false, ...spec };
}
