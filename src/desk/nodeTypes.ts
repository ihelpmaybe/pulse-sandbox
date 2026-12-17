/**
 * React Flow node type map — keep App.tsx free of the import wall.
 * Core startup nodes stay eager; shelf/DeFi/tool nodes load on demand.
 */
import {
  Suspense,
  createElement,
  lazy,
  type ComponentType,
  type ReactNode,
} from "react";
import type { NodeProps } from "@xyflow/react";
import { BlankNode } from "../BlankNode";
import { NetworkNode } from "../NetworkNode";
import { ExampleDoor } from "../modules/exampleDoor";
import { withFacingHandles } from "./withFacingHandles";

const face = withFacingHandles;

const loadingFallback = createElement(
  "div",
  { className: "desk-node-loading" },
  "Loading…",
);

type AnyNodeComponent = (props: never) => ReactNode;

function lazyNode<T extends AnyNodeComponent>(
  loader: () => Promise<{ default: T }>,
): ComponentType<NodeProps> {
  const Lazy = lazy(
    loader as unknown as () => Promise<{ default: ComponentType<NodeProps> }>,
  );
  function LazyDeskNode(props: NodeProps) {
    return createElement(
      Suspense,
      { fallback: loadingFallback },
      createElement(Lazy, props),
    );
  }
  return face(LazyDeskNode);
}

export const deskNodeTypes = {
  "example-door": face(ExampleDoor),
  blank: face(BlankNode),
  network: face(NetworkNode),
  "network-eth": lazyNode(() => import("../EthNetworkNode").then((m) => ({ default: m.EthNetworkNode }))),
  "trezor-hop": lazyNode(() => import("../TrezorHopNode").then((m) => ({ default: m.TrezorHopNode }))),
  "wallet-send": lazyNode(() => import("../WalletSendNode").then((m) => ({ default: m.WalletSendNode }))),
  "tx-history": lazyNode(() => import("../TxHistoryNode").then((m) => ({ default: m.TxHistoryNode }))),
  explorer: lazyNode(() => import("../ExplorerNode").then((m) => ({ default: m.ExplorerNode }))),
  bridge: lazyNode(() => import("../BridgeNode").then((m) => ({ default: m.BridgeNode }))),
  coins: lazyNode(() => import("../CoinsNode").then((m) => ({ default: m.CoinsNode }))),
  hex: lazyNode(() => import("../HexNode").then((m) => ({ default: m.HexNode }))),
  portfolio: lazyNode(() => import("../PortfolioNode").then((m) => ({ default: m.PortfolioNode }))),
  perch: lazyNode(() => import("../PerchNode").then((m) => ({ default: m.PerchNode }))),
  trade: lazyNode(() => import("../TradeNode").then((m) => ({ default: m.TradeNode }))),
  "pulsex-lp": lazyNode(() => import("../PulseXLpNode").then((m) => ({ default: m.PulseXLpNode }))),
  onramp: lazyNode(() => import("../OnrampNode").then((m) => ({ default: m.OnrampNode }))),
  "entry-door": lazyNode(() => import("../EntryDoorNode").then((m) => ({ default: m.EntryDoorNode }))),
  provex: lazyNode(() => import("../ProveXNode").then((m) => ({ default: m.ProveXNode }))),
  liberty: lazyNode(() => import("../LibertyNode").then((m) => ({ default: m.LibertyNode }))),
  coast: lazyNode(() => import("../CoastNode").then((m) => ({ default: m.CoastNode }))),
  kraken: lazyNode(() => import("../KrakenNode").then((m) => ({ default: m.KrakenNode }))),
  nft: lazyNode(() => import("../NftNode").then((m) => ({ default: m.NftNode }))),
  "trezor-suite": lazyNode(() => import("../TrezorSuiteNode").then((m) => ({ default: m.TrezorSuiteNode }))),
  "trezor-wallet": lazyNode(() => import("../TrezorWalletNode").then((m) => ({ default: m.TrezorWalletNode }))),
  "hw-peer": lazyNode(() => import("../HwPeerNode").then((m) => ({ default: m.HwPeerNode }))),
  "wallet-watch": lazyNode(() => import("../WalletWatchNode").then((m) => ({ default: m.WalletWatchNode }))),
  "desk-reach": lazyNode(() => import("../DeskReachNode").then((m) => ({ default: m.DeskReachNode }))),
  research: lazyNode(() => import("../ResearchNode").then((m) => ({ default: m.ResearchNode }))),
  "eco-door": lazyNode(() => import("../EcoDoorNode").then((m) => ({ default: m.EcoDoorNode }))),
  "ecosystem-atlas": lazyNode(() => import("../EcosystemAtlasNode").then((m) => ({ default: m.EcosystemAtlasNode }))),
  "ecosystem-stats": lazyNode(() => import("../EcosystemStatsNode").then((m) => ({ default: m.EcosystemStatsNode }))),
  "liquid-loans": lazyNode(() => import("../LiquidLoansNode").then((m) => ({ default: m.LiquidLoansNode }))),
  phiat: lazyNode(() => import("../PhiatNode").then((m) => ({ default: m.PhiatNode }))),
  hedron: lazyNode(() => import("../HedronNode").then((m) => ({ default: m.HedronNode }))),
  icosa: lazyNode(() => import("../IcosaNode").then((m) => ({ default: m.IcosaNode }))),
  maximus: lazyNode(() => import("../MaximusNode").then((m) => ({ default: m.MaximusNode }))),
  phux: lazyNode(() => import("../PhuxNode").then((m) => ({ default: m.PhuxNode }))),
  phame: lazyNode(() => import("../PhameNode").then((m) => ({ default: m.PhameNode }))),
  powercity: lazyNode(() => import("../PowercityNode").then((m) => ({ default: m.PowercityNode }))),
  "lite-rpc": lazyNode(() => import("../LiteRpcNode").then((m) => ({ default: m.LiteRpcNode }))),
  "fee-map": lazyNode(() => import("../FeeMapNode").then((m) => ({ default: m.FeeMapNode }))),
  "route-opt": lazyNode(() => import("../RouteOptNode").then((m) => ({ default: m.RouteOptNode }))),
  tape: lazyNode(() => import("../TapeNode").then((m) => ({ default: m.TapeNode }))),
  bubbles: lazyNode(() => import("../BubblesNode").then((m) => ({ default: m.BubblesNode }))),
  "grid-bot": lazyNode(() => import("../GridBotNode").then((m) => ({ default: m.GridBotNode }))),
  "hoodi-swap": lazyNode(() => import("../HoodiSwapNode").then((m) => ({ default: m.HoodiSwapNode }))),
  "test-market": lazyNode(() => import("../TestMarketNode").then((m) => ({ default: m.TestMarketNode }))),
  revoke: lazyNode(() => import("../RevokeNode").then((m) => ({ default: m.RevokeNode }))),
} as const;
