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
import { ResearchNode } from "../ResearchNode";
import { EcoDoorNode } from "../EcoDoorNode";
import { EcosystemAtlasNode } from "../EcosystemAtlasNode";
import { EcosystemStatsNode } from "../EcosystemStatsNode";
import { LiquidLoansNode } from "../LiquidLoansNode";
import { PhiatNode } from "../PhiatNode";
import { HedronNode } from "../HedronNode";
import { IcosaNode } from "../IcosaNode";
import { MaximusNode } from "../MaximusNode";
import { PhuxNode } from "../PhuxNode";
import { PhameNode } from "../PhameNode";
import { PowercityNode } from "../PowercityNode";
import { LiteRpcNode } from "../LiteRpcNode";
import { FeeMapNode } from "../FeeMapNode";
import { RouteOptNode } from "../RouteOptNode";
import { TapeNode } from "../TapeNode";
import { BubblesNode } from "../BubblesNode";
import { GridBotNode } from "../GridBotNode";
import { HoodiSwapNode } from "../HoodiSwapNode";
import { TestMarketNode } from "../TestMarketNode";
import { RevokeNode } from "../RevokeNode";
import { withFacingHandles } from "./withFacingHandles";
import { ExampleDoor } from "../modules/exampleDoor";

const face = withFacingHandles;

export const deskNodeTypes = {
  "example-door": face(ExampleDoor),
  blank: face(BlankNode),
  network: face(NetworkNode),
  "network-eth": face(EthNetworkNode),
  "trezor-hop": face(TrezorHopNode),
  "wallet-send": face(WalletSendNode),
  "tx-history": face(TxHistoryNode),
  explorer: face(ExplorerNode),
  bridge: face(BridgeNode),
  coins: face(CoinsNode),
  hex: face(HexNode),
  portfolio: face(PortfolioNode),
  perch: face(PerchNode),
  trade: face(TradeNode),
  "pulsex-lp": face(PulseXLpNode),
  onramp: face(OnrampNode),
  "entry-door": face(EntryDoorNode),
  provex: face(ProveXNode),
  liberty: face(LibertyNode),
  coast: face(CoastNode),
  kraken: face(KrakenNode),
  nft: face(NftNode),
  "trezor-suite": face(TrezorSuiteNode),
  "trezor-wallet": face(TrezorWalletNode),
  "hw-peer": face(HwPeerNode),
  "wallet-watch": face(WalletWatchNode),
  "desk-reach": face(DeskReachNode),
  research: face(ResearchNode),
  "eco-door": face(EcoDoorNode),
  "ecosystem-atlas": face(EcosystemAtlasNode),
  "ecosystem-stats": face(EcosystemStatsNode),
  "liquid-loans": face(LiquidLoansNode),
  phiat: face(PhiatNode),
  hedron: face(HedronNode),
  icosa: face(IcosaNode),
  maximus: face(MaximusNode),
  phux: face(PhuxNode),
  phame: face(PhameNode),
  powercity: face(PowercityNode),
  "lite-rpc": face(LiteRpcNode),
  "fee-map": face(FeeMapNode),
  "route-opt": face(RouteOptNode),
  tape: face(TapeNode),
  bubbles: face(BubblesNode),
  "grid-bot": face(GridBotNode),
  "hoodi-swap": face(HoodiSwapNode),
  "test-market": face(TestMarketNode),
  revoke: face(RevokeNode),
} as const;
