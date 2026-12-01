import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { ROUTE_OPT_MODULE } from './modules/route-opt';
import { RouteOptPanel } from './ui/RouteOptPanel';

export type RouteOptNodeData = {
  label: string;
  law: string;
};

export type RouteOptFlowNode = Node<RouteOptNodeData, 'route-opt'>;

export function RouteOptNode({ data }: NodeProps<RouteOptFlowNode>) {
  return (
    <div className="react-flow__node-trade trade-live">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || ROUTE_OPT_MODULE.label}</div>
      </div>
      <div className="meta">F6 · corridor compare</div>
      <RouteOptPanel />
      <div className="hint">{data.law || ROUTE_OPT_MODULE.notes}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeRouteOptNode(position = { x: 520, y: 480 }): RouteOptFlowNode {
  return {
    id: ROUTE_OPT_MODULE.id,
    type: 'route-opt',
    position,
    data: {
      label: ROUTE_OPT_MODULE.label,
      law: ROUTE_OPT_MODULE.notes,
    },
    deletable: true,
  };
}