import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import {
  DEFAULT_NFT_VENUE,
  NFT_VENUES,
  PULSE_NFT,
  type NftVenue,
} from "./modules/nft";
import { MintraMarketFold } from "./ui/MintraMarketFold";

export type NftNodeData = {
  label: string;
  law: string;
  venueId: NftVenue["id"];
};

export type NftFlowNode = Node<NftNodeData, "nft">;

type Status = "checking" | "up" | "down";

export function NftNode({ data, id }: NodeProps<NftFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const venueId = data.venueId || DEFAULT_NFT_VENUE.id;
  const venue = useMemo(
    () => NFT_VENUES.find((v) => v.id === venueId) ?? DEFAULT_NFT_VENUE,
    [venueId],
  );
  const [status, setStatus] = useState<Status>("checking");
  const probe = useRef<AbortController | null>(null);

  const select = useCallback(
    (next: NftVenue["id"]) => {
      updateNodeData(id, { venueId: next });
    },
    [id, updateNodeData],
  );

  const recheck = useCallback(async () => {
    probe.current?.abort();
    const controller = new AbortController();
    probe.current = controller;
    setStatus("checking");
    try {
      const r = await fetch(
        `/nft-probe?venue=${encodeURIComponent(venue.id)}`,
        { signal: controller.signal },
      );
      if (!controller.signal.aborted) setStatus(r.ok ? "up" : "down");
    } catch {
      if (!controller.signal.aborted) setStatus("down");
    }
  }, [venue.id]);

  useEffect(() => {
    void recheck();
    return () => probe.current?.abort();
  }, [recheck]);

  const open = useCallback(() => {
    window.open(venue.origin, "_blank", "noopener,noreferrer");
  }, [venue.origin]);

  const statusLabel =
    status === "checking"
      ? "checking…"
      : status === "up"
        ? `reachable · ${venue.origin.replace(/^https:\/\//, "")}`
        : "site unreachable (or blocked)";

  return (
    <div className={`react-flow__node-nft status-${status}`}>
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label}</div>
        <button type="button" className="nodrag" disabled={status === "checking"} onClick={() => void recheck()}>
          Recheck
        </button>
      </div>
      <div className="meta">{venue.role}</div>
      <div className="venue-picks nodrag">
        {NFT_VENUES.map((v) => (
          <button
            key={v.id}
            type="button"
            className={v.id === venue.id ? "selected" : ""}
            aria-pressed={v.id === venue.id}
            onClick={() => select(v.id)}
          >
            {v.label}
          </button>
        ))}
      </div>
      <div className={`status status-${status}`}>{statusLabel}</div>
      <div className="hint door-label">
        {venue.id === "mintra"
          ? "Open the marketplace to browse, or preview a Mintra transaction below."
          : "Browse and trade on the external marketplace."}
      </div>
      <div className="hint">View holdings in Portfolio or PulseScan.</div>
      <button type="button" className="nodrag primary" onClick={open}>
        Open {venue.label}
      </button>
      {venue.id === "mintra" ? <MintraMarketFold /> : null}
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeNftNode(position = { x: 1120, y: -140 }): NftFlowNode {
  return {
    id: "pulse-nft",
    type: "nft",
    position,
    data: {
      label: PULSE_NFT.label,
      law: PULSE_NFT.law,
      venueId: DEFAULT_NFT_VENUE.id,
    },
    deletable: false,
  };
}
