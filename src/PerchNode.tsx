import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { PULSE_PERCH } from "./modules/perch";
import { useDesk } from "./desk/DeskContext";

export type PerchNodeData = {
  label: string;
  role: string;
  origin: string;
  law: string;
};

export type PerchFlowNode = Node<PerchNodeData, "perch">;

function perchHref(origin: string, address: string | null): string {
  const base = (origin || PULSE_PERCH.origin).replace(/\/$/, "");
  if (!address) return base;
  const q = new URLSearchParams();
  q.set(PULSE_PERCH.deskAddressQuery, address);
  return `${base}/?${q.toString()}`;
}

/** Light Perch product card — no Connect / Suite. Hardware is Suite + Wallet tiles. */
export function PerchNode({ data }: NodeProps<PerchFlowNode>) {
  const { address } = useDesk();
  const href = perchHref(data.origin || PULSE_PERCH.origin, address);

  return (
    <div className="react-flow__node-perch">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || PULSE_PERCH.label}</div>
      </div>
      <div className="meta">product ref · not Suite</div>
      <div className="status">Peer desk · optional</div>
      <div className="hint">
        Connect → Suite lives on Trezor Suite / Wallet. This card only points at Perch.
      </div>
      <a
        className="nodrag primary"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        Open Perch
      </a>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makePerchNode(position = { x: 820, y: 40 }): PerchFlowNode {
  return {
    id: "pulse-perch",
    type: "perch",
    position,
    data: {
      label: PULSE_PERCH.label,
      role: PULSE_PERCH.role,
      origin: PULSE_PERCH.origin,
      law: PULSE_PERCH.law,
    },
    deletable: true,
  };
}
