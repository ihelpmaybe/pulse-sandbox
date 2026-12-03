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

export function HwPeerNode({ data, id }: Props) {
  const peer = HW_PEERS.find((item) => item.moduleId === id);
  const origin = peer?.origin ?? data.origin;
  const attach = peer?.attach ?? data.attach ?? "deep-link";
  return (
    <div className="react-flow__node-default react-flow__node-hw-peer">
      <Handle type="target" position={Position.Left} />
      <div className="title-row">
        <strong>{data.label}</strong>
        <span className="hint law">{attachFace(attach)}</span>
      </div>
      {origin && <a
        className="nodrag addr-live"
        href={origin}
        target="_blank"
        rel="noreferrer"
      >
        Visit {peer?.label ?? data.label}
      </a>}
      <div className="hint law">{peer?.law ?? data.law}</div>
      <div className="hint">
        This card opens the companion site. Device pairing and signing happen separately.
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
