import {
  Handle,
  Position,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useDesk } from "./desk/DeskContext";
import { HEX_MODULE } from "./modules/hex";
import { HexFrontPanel } from "./ui/HexFrontPanel";

export type HexNodeData = {
  label: string;
  law: string;
};

export type HexFlowNode = Node<HexNodeData, "hex">;

export function HexNode({ data }: NodeProps<HexFlowNode>) {
  const { address, rpcUrl } = useDesk();

  return (
    <>
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || HEX_MODULE.label}</div>
        <span className="meta">pHEX</span>
      </div>
      <HexFrontPanel rpcUrl={rpcUrl} address={address} />
      <div className="hint law">{data.law || HEX_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </>
  );
}

/** Default sits in tidy band 5 (coins/tape/HEX) — leftish so chart fits above fold. */
export function makeHexNode(position = { x: 1180, y: 120 }): HexFlowNode {
  return {
    id: HEX_MODULE.id,
    type: "hex",
    position,
    data: {
      label: HEX_MODULE.label,
      law: HEX_MODULE.law,
    },
    deletable: true,
  };
}
