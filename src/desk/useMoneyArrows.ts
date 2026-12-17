/**
 * Point an arrow along the last token that moved between a signer and a protocol.
 * Auto-wires a line when both cards are on the desk with addresses — no hand-draw first.
 * A hand-dragged arrow is left alone.
 * Path/story doors (ProveX, Coinbase, Coast) are never flipped by a chain read.
 */
import { useEffect, useMemo, useRef } from "react";
import type { Edge, Node } from "@xyflow/react";
import type { Dispatch, SetStateAction } from "react";
import { fetchBlockscoutTokenTransfers } from "../lib/blockscout";
import {
  edgeFlowSymbol,
  edgeHandMoved,
  latestMoneyMove,
  missingSignerProtocolEdges,
  moneyArrowFetchHints,
} from "./moneyArrow";
import {
  isDexRouterId,
  isPathStoryModuleId,
  isProtocolContractId,
  isSignerCardId,
  nodeMoneyAddress,
} from "./nodeMoneyAddress";
import { corridorEdgeBpsLabel } from "./corridorEdgeLabels";
import { deskMoneyEdgeFields } from "./deskEdgeDefaults";

type Plan = { source: string; target: string; symbol: string };

function isMoneyEdge(edge: Edge): boolean {
  return (
    typeof edge.data === "object" &&
    edge.data !== null &&
    (edge.data as { money?: unknown }).money === true
  );
}

export function dependsOnUnboundSigner(edge: Edge, unbound: ReadonlySet<string>): boolean {
  return isMoneyEdge(edge) && !edgeHandMoved(edge.data) &&
    (unbound.has(edge.source) || unbound.has(edge.target));
}

/** Corridor and path lines keep path labels; never flipped by chain reads. */
function isPathEdge(edge: Edge, byId: Map<string, Node>): boolean {
  if (corridorEdgeBpsLabel(edge.id)) return true;
  const source = byId.get(edge.source);
  const target = byId.get(edge.target);
  if (source && isPathStoryModuleId(source.id)) return true;
  if (target && isPathStoryModuleId(target.id)) return true;
  return false;
}

export function useMoneyArrows(
  nodes: Node[],
  edges: Edge[],
  setEdges: Dispatch<SetStateAction<Edge[]>>,
  deskAddress: string | null,
): void {
  useEffect(() => {
    const unbound = new Set(
      nodes
        .filter((node) => isSignerCardId(node.id) && !nodeMoneyAddress(node, deskAddress))
        .map((node) => node.id),
    );
    if (unbound.size === 0) return;
    const dependsOnSigner = (edge: Edge) => dependsOnUnboundSigner(edge, unbound);
    if (edges.some(dependsOnSigner)) {
      setEdges((current) => {
        const next = current.filter((edge) => !dependsOnSigner(edge));
        return next.length === current.length ? current : next;
      });
    }
  }, [deskAddress, nodes, edges, setEdges]);

  const missing = useMemo(() => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    return missingSignerProtocolEdges(nodes, edges, {
      isSigner: isSignerCardId,
      isProtocol: isProtocolContractId,
      hasAddress: (id) => {
        const node = byId.get(id);
        return Boolean(node && nodeMoneyAddress(node, deskAddress));
      },
    });
  }, [nodes, edges, deskAddress]);

  const missingKey = missing.map((m) => m.id).join("|");
  const missingRef = useRef(missing);
  missingRef.current = missing;

  useEffect(() => {
    const need = missingRef.current;
    if (need.length === 0) return;
    setEdges((eds) => {
      const have = new Set(eds.map((e) => e.id));
      const add: Edge[] = [];
      for (const row of need) {
        if (have.has(row.id)) continue;
        add.push({
          id: row.id,
          source: row.signerId,
          target: row.protocolId,
          ...deskMoneyEdgeFields(),
        });
      }
      return add.length ? [...eds, ...add] : eds;
    });
  }, [missingKey, setEdges]);

  const jobs = useMemo(() => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const list: {
      edgeId: string;
      sourceId: string;
      targetId: string;
      sourceAddr: string;
      targetAddr: string;
      query: string;
      other: string;
      preferIn: boolean;
      forceSymbol?: string;
      preferSymbols?: readonly string[];
    }[] = [];
    for (const edge of edges) {
      if (edgeHandMoved(edge.data)) continue;
      if (isPathEdge(edge, byId)) continue;
      /* Only money arrows get direction/symbol from chain reads */
      if (!isMoneyEdge(edge)) continue;
      const source = byId.get(edge.source);
      const target = byId.get(edge.target);
      if (!source || !target) continue;
      const sourceAddr = nodeMoneyAddress(source, deskAddress);
      const targetAddr = nodeMoneyAddress(target, deskAddress);
      if (!sourceAddr || !targetAddr || sourceAddr === targetAddr) continue;
      const queryWallet =
        isProtocolContractId(source.id) && !isProtocolContractId(target.id);
      const query = queryWallet ? targetAddr : sourceAddr;
      const other = query === sourceAddr ? targetAddr : sourceAddr;
      const protocolId = isProtocolContractId(source.id)
        ? source.id
        : isProtocolContractId(target.id)
          ? target.id
          : "";
      list.push({
        edgeId: edge.id,
        sourceId: edge.source,
        targetId: edge.target,
        sourceAddr,
        targetAddr,
        query,
        other,
        preferIn: isDexRouterId(protocolId),
        ...moneyArrowFetchHints(protocolId),
      });
    }
    return list;
  }, [nodes, edges, deskAddress]);

  const jobKey = jobs
    .map((j) => {
      const pair =
        j.sourceId < j.targetId
          ? `${j.sourceId}~${j.targetId}`
          : `${j.targetId}~${j.sourceId}`;
      return `${j.edgeId}:${pair}:${j.query}:${j.other}`;
    })
    .join("|");
  const jobsRef = useRef(jobs);
  jobsRef.current = jobs;

  useEffect(() => {
    const jobs = jobsRef.current;
    if (jobs.length === 0) return;
    let cancel = false;
    const run = async () => {
      const cache = new Map<
        string,
        Awaited<ReturnType<typeof fetchBlockscoutTokenTransfers>>
      >();
      const plans = new Map<string, Plan>();
      for (const job of jobs) {
        let rows = cache.get(job.query);
        if (!rows) {
          try {
            rows = await fetchBlockscoutTokenTransfers(job.query, 40);
          } catch {
            continue;
          }
          cache.set(job.query, rows);
        }
        if (cancel) return;
        if (rows.error) continue;
        const move = latestMoneyMove(rows.rows, job.other, {
          preferIn: job.preferIn,
          forceSymbol: job.forceSymbol,
          preferSymbols: job.preferSymbols,
        });
        if (!move) continue;
        const sender = move.selfSent ? job.query : job.other;
        const source =
          sender === job.sourceAddr ? job.sourceId : job.targetId;
        const target =
          source === job.sourceId ? job.targetId : job.sourceId;
        plans.set(job.edgeId, { source, target, symbol: move.symbol });
      }
      if (cancel || plans.size === 0) return;
      setEdges((eds) => {
        let changed = false;
        const next = eds.map((edge) => {
          const plan = plans.get(edge.id);
          if (!plan || edgeHandMoved(edge.data)) return edge;
          const samePair =
            (edge.source === plan.source && edge.target === plan.target) ||
            (edge.source === plan.target && edge.target === plan.source);
          if (!samePair) return edge;
          const flow = edgeFlowSymbol(edge.data);
          if (
            edge.source === plan.source &&
            edge.target === plan.target &&
            flow === plan.symbol
          ) {
            return edge;
          }
          changed = true;
          return {
            ...edge,
            source: plan.source,
            target: plan.target,
            data: {
              ...(edge.data as object | undefined),
              money: true,
              flow: plan.symbol,
            },
          };
        });
        return changed ? next : eds;
      });
    };
    void run();
    return () => {
      cancel = true;
    };
  }, [jobKey, setEdges]);
}
