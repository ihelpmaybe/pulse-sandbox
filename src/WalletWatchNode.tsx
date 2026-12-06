import { useState } from "react";
import { Handle, Position, useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import { isWatchAddr } from "./ui/walletWatchUtils";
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
  const { getNode, addNodes } = useReactFlow();
  const [nextWallet, setNextWallet] = useState("");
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
        <summary>Watch another wallet</summary>
        <form onSubmit={(event) => {
          event.preventDefault();
          const current = getNode(id);
          const wallet = nextWallet.trim();
          if (!current || !isWatchAddr(wallet)) return;
          const position = {
            x: current.position.x + (current.measured?.width ?? 340) + 24,
            y: current.position.y,
          };
          void addNodes(makeWalletWatchNode(position, wallet));
          setNextWallet("");
        }}>
          <label>Watch address <input value={nextWallet} placeholder="0x…"
            onChange={(event) => setNextWallet(event.target.value)} /></label>
          <button type="submit" disabled={!isWatchAddr(nextWallet.trim())}>Add wallet watch</button>
        </form>
      </details>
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
  overrideAddress = "",
): WalletWatchFlowNode {
  return {
    id: overrideAddress ? `${WALLET_WATCH_MODULE.id}-${crypto.randomUUID()}` : WALLET_WATCH_MODULE.id,
    type: WALLET_WATCH_MODULE.type,
    position,
    data: {
      label: WALLET_WATCH_MODULE.label,
      law: WALLET_WATCH_MODULE.law,
      overrideAddress,
      portfolioVenueId: readLastPortfolioVenueId(),
      priceEnrichSource: "auto",
      hideZeroBalances: false,
    },
    deletable: true,
  };
}
