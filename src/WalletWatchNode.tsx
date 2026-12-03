import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  portfolioVenueById,
  readLastPortfolioVenueId,
} from "./modules/portfolio";
import {
  WALLET_WATCH_MODULE,
  type WalletWatchNodeData,
} from "./modules/wallet-watch";
import { WalletWatchPanel } from "./ui/WalletWatchPanel";

export type { WalletWatchNodeData } from "./modules/wallet-watch";

export type WalletWatchFlowNode = Node<WalletWatchNodeData, "wallet-watch">;

export function WalletWatchNode({ data, id }: NodeProps<WalletWatchFlowNode>) {
  const venue = portfolioVenueById(
    data.portfolioVenueId || readLastPortfolioVenueId(),
  );
  return (
    <div className="react-flow__node-wallet-watch">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title">{data.label || WALLET_WATCH_MODULE.label}</div>
      <div className="meta">
        <span className="ww-venue-face-chip" title="Attached portfolio face">
          {venue.label}
        </span>{" "}
        Watched address · balances and activity
      </div>
      <WalletWatchPanel nodeId={id} data={data} />
      <details className="nodrag nowheel">
        <summary>Lena View chart</summary>
        <section aria-label="Lena View chart host" data-chart-host="lena-view">
          <p className="hint">No bar feed connected.</p>
        </section>
      </details>
      <div className="hint">{data.law || WALLET_WATCH_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeWalletWatchNode(
  position = { x: 40, y: 320 },
): WalletWatchFlowNode {
  return {
    id: WALLET_WATCH_MODULE.id,
    type: WALLET_WATCH_MODULE.type,
    position,
    data: {
      label: WALLET_WATCH_MODULE.label,
      law: WALLET_WATCH_MODULE.law,
      overrideAddress: "",
      portfolioVenueId: readLastPortfolioVenueId(),
      priceEnrichSource: "auto",
      hideZeroBalances: false,
    },
    deletable: true,
  };
}
