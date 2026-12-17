import { useCallback, useMemo } from "react";
import { Handle, Position, useStore, type Node, type NodeProps } from "@xyflow/react";
import { feeFaceFromLegs } from "./fees/feeFace";
import {
  defaultEntryNodeData,
  type EntryDef,
} from "./modules/entries";
import {
  ENTRY_DOOR_MODULE,
  type OnrampLastQuote,
  type OnrampNodeData,
} from "./modules/onramp";
import { ChangeNowQuotePanel } from "./ui/ChangeNowQuotePanel";
import { DoorPackOnlyHint } from "./ui/DoorPackOnlyHint";
import { FeeFaceBadge } from "./ui/FeeFaceBadge";
import { HyperlaneIgpPanel } from "./ui/HyperlaneIgpPanel";
import { OnrampFeePanel } from "./ui/OnrampFeePanel";
import { RubicQuotePanel } from "./ui/RubicQuotePanel";

export type { OnrampNodeData } from "./modules/onramp";

export type EntryDoorFlowNode = Node<OnrampNodeData, "entry-door">;

type Props = NodeProps<EntryDoorFlowNode>;

function lastQuoteOneLiner(lq: OnrampLastQuote): string {
  const bits: string[] = [];
  if (lq.amountIn) bits.push(`in ${lq.amountIn}`);
  bits.push(`→ ${lq.destAmount}`);
  if (lq.percentFee != null && Number.isFinite(lq.percentFee)) {
    bits.push(`${lq.percentFee}%`);
  }
  if (lq.providerType) bits.push(lq.providerType);
  return bits.join(" · ");
}

function safeHttpOrigin(raw: string | undefined): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : "";
  } catch {
    return "";
  }
}

export function EntryDoorNode({ data, id }: Props) {
  const origin = safeHttpOrigin(data.origin);
  const duplicateVenueDoor = useStore((s) =>
    s.nodes.some(
      (n) =>
        n.type === "entry-door" &&
        n.id !== id &&
        (n.data as OnrampNodeData | undefined)?.venueId === data.venueId,
    ),
  );
  const isRubic = data.venueId === "rubic";
  const isPulseSwapBridge = data.venueId === "pulseswap-bridge";
  const isTokensExpress = data.venueId === "tokensexpress";
  const isChangeNow = data.venueId === "changenow";
  /* Keep door state until a real quote stamps; never show a live badge when empty. */
  const quote = data.lastQuote;
  const savedQuote = (isRubic || isChangeNow) && quote && Number.isFinite(quote.at) &&
    (!quote.venueId || quote.venueId === data.venueId) ? quote : null;
  const isLiveQuote = Boolean(savedQuote);
  const isOldGlory = data.venueId === "oldglory";
  const openLabel = isOldGlory ? "View NxtGen at Old Glory Bank"
    : data.venueId === "pulsegate" ? "Read Pulse Gate setup guide"
    : `Open ${data.venueLabel}`;
  const isDoorPackOnly =
    data.venueId === "rampnow" ||
    data.venueId === "simpleswap" ||
    data.venueId === "gibs" ||
    data.venueId === "peer" ||
    data.venueId === "pulseln" ||
    data.venueId === "umbra" ||
    data.venueId === "pulsegate" ||
    isOldGlory;
  const doorPackReason =
    data.venueId === "rampnow"
      ? "partner HMAC key"
      : data.venueId === "simpleswap"
        ? "v3 x-api-key"
        : data.venueId === "peer"
          ? "≠ ProveX · no public quote API on desk yet"
          : isOldGlory
            ? "bank door · NxtGen crypto not live · Pulse-aligned placeholder"
            : data.venueId === "gibs" ||
                data.venueId === "pulseln" ||
                data.venueId === "umbra" ||
                data.venueId === "pulsegate"
              ? "no public quote API on desk yet"
              : undefined;

  const open = useCallback(() => {
    if (origin) window.open(origin, "_blank", "noopener,noreferrer");
  }, [origin]);

  const claimGrade =
    data.feeHop?.legs?.[0]?.note?.match(/claim_grade:\s*(\w+)/)?.[1] ?? null;
  const feeFace = useMemo(() => {
    const plan = feeFaceFromLegs(data.feeHop?.legs);
    if (isOldGlory) return "Fees unconfirmed";
    if (isChangeNow) return "Fee included in provider rate";
    if (savedQuote && savedQuote.percentFee != null && Number.isFinite(savedQuote.percentFee)) {
      return `Quoted · ${savedQuote.percentFee}%`;
    }
    return plan && `Plan · ${plan}`;
  }, [data.feeHop?.legs, isOldGlory, isChangeNow, savedQuote]);

  return (
    <div className="react-flow__node-trade venue-entry-door">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || ENTRY_DOOR_MODULE.label}</div>
        <FeeFaceBadge
          face={feeFace}
        />
      </div>
      <button type="button" className="nodrag primary" disabled={!origin} onClick={open}>
        {origin ? openLabel : "No public URL"}
      </button>
      <div className="meta">
        {data.venueId === "peer"
          ? "≠ ProveX · buy USDC on Peer, then bridge. Fees depend on the payment method."
          : isOldGlory
            ? "NxtGen program information · desk has no bank quote"
            : isLiveQuote
              ? `Saved estimate · ${data.venueLabel}`
              : isRubic || isChangeNow
                ? `door · ${data.venueLabel} · opens the site · quote to promote`
                : isPulseSwapBridge
                ? `door + IGP read · delivery=explorer · ${data.venueLabel}`
                : isTokensExpress
                  ? `down/blocked · ${data.venueLabel} · fee pack`
                  : `door · ${data.venueLabel} · fee pack · deep-link`}
        {claimGrade ? ` · claim_grade ${claimGrade}` : ""}
      </div>
      {duplicateVenueDoor ? (
        <div
          className="hint warn"
          title="Pull from desk dedupes same venue — keeps first hop only"
        >
          another {data.venueLabel} door on map · pull keeps first only
        </div>
      ) : null}
      {savedQuote ? (
        <div
          className="hint quote-stamp"
          title={`quoted ${new Date(savedQuote.at).toLocaleString()}`}
        >
          {new Date(savedQuote.at).toLocaleString()} · {lastQuoteOneLiner(savedQuote)}
        </div>
      ) : null}
      <div
        className="hint truncate"
        title={origin}
      >{isTokensExpress ? "blocked from desk · " : ""}
        {isTokensExpress ? "tokensex.link 403" : origin.replace(/^https:\/\//, "")}
      </div>
      {isRubic ? <RubicQuotePanel nodeId={id} data={data} /> : null}
      {isPulseSwapBridge ? <HyperlaneIgpPanel /> : null}
      {isChangeNow ? <ChangeNowQuotePanel nodeId={id} data={data} /> : null}
      <details className="nodrag">
        <summary>Planning fees</summary>
        <OnrampFeePanel nodeId={id} data={data} />
      </details>
      {isDoorPackOnly ? (
        <DoorPackOnlyHint reason={doorPackReason} />
      ) : !isLiveQuote && !isPulseSwapBridge && !isTokensExpress ? (
        <div className="hint door-label">
          door · deep-link · fee pack manual · not in-module
        </div>
      ) : null}
      <div className="hint">{data.law || ENTRY_DOOR_MODULE.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeEntryDoorNode(
  def: EntryDef,
  position = { x: 40, y: 80 },
): EntryDoorFlowNode {
  return {
    id: def.moduleId,
    type: ENTRY_DOOR_MODULE.type,
    position,
    data: defaultEntryNodeData(def),
    deletable: true,
  };
}
