import { useCallback, useEffect, useMemo, useState } from "react";
import { takeWalkDeskExpand } from "./desk/pendingWalkExpand";
import { expandWalk } from "./desk/expandWalk";
import { Handle, Position, useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import { validateWalkPack } from "./modules/walkPack";
import { feeFaceFromLegs } from "./fees/feeFace";
import {
  ONRAMP_COINBASE_ORIGIN,
  ONRAMP_MODULE,
  defaultOnrampNodeData,
  type OnrampNodeData,
} from "./modules/onramp";
import { DoorPackOnlyHint } from "./ui/DoorPackOnlyHint";
import { FeeFaceBadge } from "./ui/FeeFaceBadge";
import { OnrampFeePanel } from "./ui/OnrampFeePanel";
import { RouteWalkPoster } from "./ui/RouteWalkPoster";

export type { OnrampNodeData } from "./modules/onramp";

export type OnrampFlowNode = Node<OnrampNodeData, "onramp">;

export function OnrampNode({ data, id }: NodeProps<OnrampFlowNode>) {
  const { updateNodeData, addNodes, addEdges, getNodes, getEdges } = useReactFlow();
  const [walkStatus, setWalkStatus] = useState("");
  const walk = useMemo(() => validateWalkPack(data.walkPack), [data.walkPack]);
  const origin = data.origin || ONRAMP_COINBASE_ORIGIN;
  const feeFace = useMemo(
    () => feeFaceFromLegs(data.feeHop?.legs),
    [data.feeHop?.legs],
  );

  const open = useCallback(() => {
    window.open(origin, "_blank", "noopener,noreferrer");
  }, [origin]);

  const placeWalkPack = useCallback(async (walkPack: NonNullable<ReturnType<typeof validateWalkPack>>) => {
    const { MODULE_REGISTRY } = await import("./modules/registryShelf");
    const { addedNodes, addedEdges, unmapped } = expandWalk(
      walkPack.walk.steps,
      getNodes(),
      getEdges(),
      MODULE_REGISTRY,
    );
    addNodes(addedNodes);
    addEdges(addedEdges);
    updateNodeData(id, { walkPack });
    setWalkStatus(
      `Walk saved. Modules added: ${addedNodes.length}. Arrows added: ${addedEdges.length}.` +
        (unmapped ? ` Steps without a desk module: ${unmapped}.` : ""),
    );
  }, [addEdges, addNodes, getEdges, getNodes, id, updateNodeData]);

  useEffect(() => {
    if (id !== "onramp-coinbase") return;
    const pending = takeWalkDeskExpand();
    if (!pending?.walk.steps.length) return;
    void placeWalkPack(pending);
  }, [id, placeWalkPack]);

  return (
    <div className="venue-onramp">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || ONRAMP_MODULE.label}</div>
        <FeeFaceBadge face={feeFace} title="Fee pack on this door" />
      </div>
      <div className="meta">
        The provider handles identity checks, payment and withdrawal. Once funds
        reach your wallet, you can review transactions on the desk.
      </div>
      <div className="hint truncate" title={origin}>
        Destination · {origin.replace(/^https:\/\//, "")}
      </div>
      <OnrampFeePanel nodeId={id} data={data} />
      {id === "onramp-coinbase" || data.venueLabel === "Coinbase" ? (
        <RouteWalkPoster
          pack={walk ?? undefined}
          getDeskNodes={getNodes}
          getDeskEdges={getEdges}
          onImport={placeWalkPack}
        />
      ) : null}
      {walkStatus && <p role="status">{walkStatus}</p>}
      <DoorPackOnlyHint reason="desk uses manual fee inputs" />
      <div className="hint">{data.law || ONRAMP_MODULE.law}</div>
      {id === "onramp-coinbase" || data.venueLabel === "Coinbase" ? (
        <div className="hint" title="ReceiveQrFace on Trezor — EIP-681 QR for phone send">
          Receive QR · Trezor node → Receive / QR · phone scans after Coinbase buy
        </div>
      ) : null}
      <button type="button" className="nodrag primary" onClick={open}>
        Open {data.venueLabel}
      </button>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeOnrampNode(
  position = { x: 40, y: 80 },
): OnrampFlowNode {
  return {
    id: ONRAMP_MODULE.id,
    type: ONRAMP_MODULE.type,
    position,
    data: defaultOnrampNodeData(),
    deletable: true,
  };
}
