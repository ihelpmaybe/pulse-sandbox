import { useCallback, useEffect, useState } from "react";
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

type Status = "checking" | "up" | "down";

export function PerchNode({ data }: NodeProps<PerchFlowNode>) {
  const { address } = useDesk();
  const [status, setStatus] = useState<Status>("checking");
  const [probeMeta, setProbeMeta] = useState<string | null>(null);

  const recheck = useCallback(async () => {
    setStatus("checking");
    setProbeMeta(null);
    try {
      const r = await fetch("/perch-probe", { method: "GET" });
      if (r.ok) {
        setStatus("up");
        setProbeMeta(`:5174 · HTTP ${r.status}`);
        return;
      }
      const raw = (await r.text()).trim();
      let detail = `HTTP ${r.status}`;
      try {
        const j = JSON.parse(raw) as { error?: string };
        if (j.error) detail = j.error;
        else if (raw) detail = raw.slice(0, 80);
      } catch {
        if (raw) detail = raw.slice(0, 80);
      }
      setStatus("down");
      setProbeMeta(detail);
    } catch (e) {
      setStatus("down");
      setProbeMeta(e instanceof Error ? e.message : "unreachable");
    }
  }, []);

  useEffect(() => {
    void recheck();
  }, [recheck]);

  const openPerch = useCallback(() => {
    const url = new URL(data.origin);
    if (address) {
      url.searchParams.set(PULSE_PERCH.deskAddressQuery, address);
    }
    window.open(url.toString(), "_blank", "noopener,noreferrer");
  }, [address, data.origin]);

  const statusLabel =
    status === "checking"
      ? "probing :5174…"
      : status === "up"
        ? `local-up · ${data.origin}`
        : `offline · ${data.origin} not listening`;

  return (
    <div
      className={`react-flow__node-perch status-${status}${status === "up" ? " local-up" : ""}`}
    >
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label}</div>
        <button type="button" className="nodrag" onClick={() => void recheck()}>
          Recheck
        </button>
      </div>
      <div className="meta">{data.role}</div>
      <div className={`status status-${status}`}>{statusLabel}</div>
      {probeMeta && status !== "checking" ? (
        <div className="hint">{probeMeta}</div>
      ) : null}
      {status === "down" ? (
        <div className="hint">run Perch dev server on port 5174 — desk will not auto-start</div>
      ) : null}
      {address ? (
        <div className="hint">
          Open passes ?{PULSE_PERCH.deskAddressQuery}={address.slice(0, 8)}…
        </div>
      ) : null}
      <div className="hint">{data.law}</div>
      <div className="hint">modular wrap · not a second wallet</div>
      <button type="button" className="nodrag primary" onClick={openPerch}>
        Open Perch
      </button>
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
    deletable: false,
  };
}