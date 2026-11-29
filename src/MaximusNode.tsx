import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { MAXIMUS_MODULE } from "./modules/maximus";
import { MaximusFold } from "./ui/MaximusFold";

export type MaximusNodeData = { label: string; law: string };
export type MaximusFlowNode = Node<MaximusNodeData, "maximus">;

export function MaximusNode({ data }: NodeProps<MaximusFlowNode>) {
  return (
    <div className="react-flow__node-trade trade-live">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || MAXIMUS_MODULE.label}</div>
        <a
          className="hint nodrag"
          href={MAXIMUS_MODULE.url}
          target="_blank"
          rel="noreferrer"
        >
          site
        </a>
      </div>
      <div className="meta">TEAM · pMAXI pools · clear-sign</div>
      <MaximusFold />
      <div className="hint">{data.law || MAXIMUS_MODULE.notes}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeMaximusNode(
  position = { x: 1040, y: 720 },
): MaximusFlowNode {
  return {
    id: MAXIMUS_MODULE.id,
    type: "maximus",
    position,
    data: { label: MAXIMUS_MODULE.label, law: MAXIMUS_MODULE.notes },
    deletable: true,
  };
}