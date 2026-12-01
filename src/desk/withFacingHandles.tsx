/**
 * Extra docks so an arrow can leave the left or enter the right
 * when the next card sits on that side. Existing in/out handles stay.
 */
import type { ComponentType } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";

export function withFacingHandles<P extends NodeProps>(
  Node: ComponentType<P>,
): ComponentType<P> {
  function FacingNode(props: P) {
    return (
      <>
        <Handle type="source" position={Position.Left} id="out-left" />
        <Handle type="target" position={Position.Right} id="in-right" />
        <Node {...props} />
      </>
    );
  }
  FacingNode.displayName = `Facing(${Node.displayName || Node.name || "Node"})`;
  return FacingNode;
}
