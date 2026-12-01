import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { ICOSA_MODULE } from "./modules/icosa";
import { IcosaFold } from "./ui/IcosaFold";
import { HsiDeskChecklist } from "./ui/HsiDeskChecklist";

export type IcosaNodeData = {
  label: string;
  law: string;
};

export type IcosaFlowNode = Node<IcosaNodeData, "icosa">;

export function IcosaNode({ data }: NodeProps<IcosaFlowNode>) {
  return (
    <div className="react-flow__node-trade trade-live">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || ICOSA_MODULE.label}</div>
      </div>
      <div className="meta">ICSA · HDRN stake · clear-sign</div>
      <HsiDeskChecklist lane="icosa" />
      <IcosaFold />
      <div className="hint">{data.law || ICOSA_MODULE.notes}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeIcosaNode(position = { x: 1180, y: 720 }): IcosaFlowNode {
  return {
    id: ICOSA_MODULE.id,
    type: "icosa",
    position,
    data: {
      label: ICOSA_MODULE.label,
      law: ICOSA_MODULE.notes,
    },
    deletable: true,
  };
}
