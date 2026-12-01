import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  defaultTestMarketNodeData,
  TEST_MARKET_ID,
  TEST_MARKET_MODULE,
  type TestMarketNodeData,
} from "./modules/test-market";
import { TestMarketPanel } from "./ui/TestMarketPanel";

export type { TestMarketNodeData } from "./modules/test-market";

export type TestMarketFlowNode = Node<TestMarketNodeData, "test-market">;

export function TestMarketNode({ data }: NodeProps<TestMarketFlowNode>) {
  return (
    <div>
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || TEST_MARKET_MODULE.label}</div>
      </div>
      <TestMarketPanel />
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeTestMarketNode(
  position = { x: 860, y: 280 },
): TestMarketFlowNode {
  return {
    id: TEST_MARKET_ID,
    type: "test-market",
    position,
    data: defaultTestMarketNodeData(),
    style: { width: 300 },
    deletable: true,
  };
}
