/**
 * Latest real token move between two addresses.
 * `rows` are transfers for `self` (Blockscout tokentx).
 */
export type MoneyMove = {
  /** True when `self` sent the token to `other`. */
  selfSent: boolean;
  symbol: string;
};

export function latestMoneyMove(
  rows: readonly {
    counterparty: string;
    direction: "in" | "out";
    symbol: string;
    dustSuspect?: boolean;
  }[],
  other: string,
  opts?: {
    /** hours-002 — swap receive usually arrives from the router */
    preferIn?: boolean;
    /** hours-013 — HEX stake label stays HEX */
    forceSymbol?: string;
    /** hours-064 — LL prefers PLS/WPLS over USDL debt rows */
    preferSymbols?: readonly string[];
  },
): MoneyMove | null {
  const want = other.toLowerCase();
  const matches = rows.filter(
    (row) => row.counterparty.toLowerCase() === want && !row.dustSuspect,
  );
  if (matches.length === 0) return null;
  const preferred = opts?.preferSymbols?.map((s) => s.toUpperCase());
  const preferHit =
    preferred && preferred.length
      ? matches.find((row) => preferred.includes(row.symbol.trim().toUpperCase()))
      : undefined;
  const hit =
    preferHit ??
    (opts?.preferIn
      ? matches.find((row) => row.direction === "in")
      : undefined) ??
    matches[0]!;
  const symbol = (opts?.forceSymbol ?? hit.symbol).trim();
  if (!symbol) return null;
  return { selfSent: hit.direction === "out", symbol };
}

/** Blockscout row pickers per protocol card — hours-001 earn stack */
export function moneyArrowFetchHints(protocolId: string): {
  forceSymbol?: string;
  preferSymbols?: readonly string[];
} {
  switch (protocolId) {
    case "pulse-hex":
      return { forceSymbol: "HEX" };
    case "lend-liquidloans":
      return { preferSymbols: ["WPLS", "PLS", "WETH"] };
    case "lend-powercity":
      return { preferSymbols: ["PLSX", "WPLS", "PLS"] };
    case "hex-hedron":
      return { preferSymbols: ["HEX", "HDRN"] };
    case "hex-icosa":
      return { preferSymbols: ["ICSA", "HDRN"] };
    case "stake-maximus":
      return { preferSymbols: ["TEAM"] };
    case "phux-vault":
      return { preferSymbols: ["USDC", "eUSDC", "WPLS"] };
    default:
      return {};
  }
}

export function edgeHandMoved(data: unknown): boolean {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as { hand?: unknown }).hand === true
  );
}

export function edgeFlowSymbol(data: unknown): string | null {
  if (typeof data !== "object" || data === null) return null;
  const flow = (data as { flow?: unknown }).flow;
  return typeof flow === "string" && flow.trim() ? flow.trim() : null;
}

export function moneyEdgeId(signerId: string, protocolId: string): string {
  return `money-${signerId}-${protocolId}`;
}

function undirectedPair(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

const SIGNER_PREF = ["wallet-watch", "trezor-wallet", "trezor-from", "tx-history"];

/**
 * Signer × protocol pairs that still need an auto money edge.
 * Does not create edges when either side lacks a chain address.
 */
export function missingSignerProtocolEdges(
  nodes: readonly { id: string }[],
  edges: readonly { source: string; target: string }[],
  opts: {
    isSigner: (id: string) => boolean;
    isProtocol: (id: string) => boolean;
    hasAddress: (id: string) => boolean;
  },
): { id: string; signerId: string; protocolId: string }[] {
  const signers = nodes.filter((n) => opts.isSigner(n.id) && opts.hasAddress(n.id));
  const protocols = nodes.filter((n) => opts.isProtocol(n.id) && opts.hasAddress(n.id));
  if (!signers.length || !protocols.length) return [];
  const signer =
    SIGNER_PREF.map((id) => signers.find((s) => s.id === id)).find(Boolean) ?? signers[0];
  const linked = new Set(edges.map((e) => undirectedPair(e.source, e.target)));
  const out: { id: string; signerId: string; protocolId: string }[] = [];
  for (const protocol of protocols) {
    /* hours-108 — never draw a card at itself */
    if (protocol.id === signer.id) continue;
    if (linked.has(undirectedPair(signer.id, protocol.id))) continue;
    out.push({
      id: moneyEdgeId(signer.id, protocol.id),
      signerId: signer.id,
      protocolId: protocol.id,
    });
  }
  return out;
}
