import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  defaultHwPeerNodeData,
  HW_PEERS,
  type HwPeerDef,
  type HwPeerNodeData,
} from "./modules/hwPeers";

export type HwPeerFlowNode = Node<HwPeerNodeData, "hw-peer">;

type Props = NodeProps<HwPeerFlowNode>;

function attachFace(attach: string): string {
  if (attach === "inject") return "opens site / browser inject";
  if (attach === "airgap") return "airgap companion · not USB here";
  if (attach === "trezor-connect") return "Trezor Connect";
  return "opens companion site · no in-desk sign";
}

export function HwPeerNode({ data }: Props) {
  const origin = data.origin || "https://";
  const attach = data.attach || "deep-link";
  return (
    <div className="react-flow__node-default react-flow__node-hw-peer">
      <Handle type="target" position={Position.Left} />
      <div className="title-row">
        <strong>{data.label}</strong>
        <span className="hint law">{attachFace(attach)}</span>
      </div>
      <div className="hint law">{data.law}</div>
      <a
        className="hint addr-live"
        href={origin}
        target="_blank"
        rel="noreferrer"
      >
        Open companion site
      </a>
      <div className="hint">
        Door only — does not sign on this card. Sign with Connect wallet (top)
        or the Trezor Wallet module. Phone buy → Trezor Wallet → Receive / QR.
      </div>
      {attach === "inject" ? (
        <div className="hint">
          If this brand has a browser extension, use Connect wallet up top.
        </div>
      ) : null}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

export function makeHwPeerNode(
  peer: HwPeerDef,
  position: { x: number; y: number },
): HwPeerFlowNode {
  return {
    id: peer.moduleId,
    type: "hw-peer",
    position,
    data: defaultHwPeerNodeData(peer),
  };
}

export function makeHwPeerNodeById(
  moduleId: string,
  position: { x: number; y: number },
): HwPeerFlowNode | null {
  const peer = HW_PEERS.find((p) => p.moduleId === moduleId);
  if (!peer) return null;
  return makeHwPeerNode(peer, position);
}
