/**
 * React Flow node type map — keep App.tsx free of the import wall.
 */
import { BlankNode } from "../BlankNode";
import { NetworkNode } from "../NetworkNode";
import { EthNetworkNode } from "../EthNetworkNode";
import { TrezorHopNode } from "../TrezorHopNode";
import { WalletSendNode } from "../WalletSendNode";
import { TxHistoryNode } from "../TxHistoryNode";
import { ExplorerNode } from "../ExplorerNode";
import { PortfolioNode } from "../PortfolioNode";
import { PerchNode } from "../PerchNode";
import { TradeNode } from "../TradeNode";
import { PulseXLpNode } from "../PulseXLpNode";
import { OnrampNode } from "../OnrampNode";
import { EntryDoorNode } from "../EntryDoorNode";
import { ProveXNode } from "../ProveXNode";
import { LibertyNode } from "../LibertyNode";
import { CoastNode } from "../CoastNode";
import { KrakenNode } from "../KrakenNode";
import { NftNode } from "../NftNode";
import { BridgeNode } from "../BridgeNode";
import { CoinsNode } from "../CoinsNode";
import { HexNode } from "../HexNode";
import { TrezorSuiteNode } from "../TrezorSuiteNode";
import { TrezorWalletNode } from "../TrezorWalletNode";
import { HwPeerNode } from "../HwPeerNode";
import { WalletWatchNode } from "../WalletWatchNode";
import { DeskReachNode } from "../DeskReachNode";
import { EcoDoorNode } from "../EcoDoorNode";
import { EcosystemAtlasNode } from "../EcosystemAtlasNode";
import { EcosystemStatsNode } from "../EcosystemStatsNode";
import { LiquidLoansNode } from "../LiquidLoansNode";
import { PhiatNode } from "../PhiatNode";
import { HedronNode } from "../HedronNode";
import { MaximusNode } from "../MaximusNode";
import { PhuxNode } from "../PhuxNode";
import { PhameNode } from "../PhameNode";
import { PowercityNode } from "../PowercityNode";
import { RouteWalkNode } from "../RouteWalkNode";
import { LiteRpcNode } from "../LiteRpcNode";
import { FeeMapNode } from "../FeeMapNode";
import { RouteOptNode } from "../RouteOptNode";

export const deskNodeTypes = {
  blank: BlankNode,
  network: NetworkNode,
  "network-eth": EthNetworkNode,
  "trezor-hop": TrezorHopNode,
  "wallet-send": WalletSendNode,
  "tx-history": TxHistoryNode,
  explorer: ExplorerNode,
  bridge: BridgeNode,
  coins: CoinsNode,
  hex: HexNode,
  portfolio: PortfolioNode,
  perch: PerchNode,
  trade: TradeNode,
  "pulsex-lp": PulseXLpNode,
  onramp: OnrampNode,
  "entry-door": EntryDoorNode,
  provex: ProveXNode,
  liberty: LibertyNode,
  coast: CoastNode,
  kraken: KrakenNode,
  nft: NftNode,
  "trezor-suite": TrezorSuiteNode,
  "trezor-wallet": TrezorWalletNode,
  "hw-peer": HwPeerNode,
  "wallet-watch": WalletWatchNode,
  "desk-reach": DeskReachNode,
  "eco-door": EcoDoorNode,
  "ecosystem-atlas": EcosystemAtlasNode,
  "ecosystem-stats": EcosystemStatsNode,
  "liquid-loans": LiquidLoansNode,
  phiat: PhiatNode,
  hedron: HedronNode,
  maximus: MaximusNode,
  phux: PhuxNode,
  phame: PhameNode,
  powercity: PowercityNode,
  "route-walk": RouteWalkNode,
  "lite-rpc": LiteRpcNode,
  "fee-map": FeeMapNode,
  "route-opt": RouteOptNode,
} as const;
