import { useCallback, useMemo } from "react";
import { Handle, Position, useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import { feeFaceFromLegs, feeFacePreferLive } from "./fees/feeFace";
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

export function EntryDoorNode({ data, id }: Props) {
  const { getNodes } = useReactFlow();
  const origin = data.origin || "https://";
  const duplicateVenueDoor = useMemo(() => {
    return getNodes().some(
      (n) =>
        n.type === "entry-door" &&
        n.id !== id &&
        (n.data as OnrampNodeData).venueId === data.venueId,
    );
  }, [data.venueId, getNodes, id]);
  const isRubic = data.venueId === "rubic";
  const isPulseSwapBridge = data.venueId === "pulseswap-bridge";
  const isTokensExpress = data.venueId === "tokensexpress";
  const isChangeNow = data.venueId === "changenow";
  /* hours-115 — door until a real quote stamps; never wear live badge empty */
  const isLiveQuote = Boolean(
    (isRubic || isChangeNow) && data.lastQuote && Number.isFinite(data.lastQuote.at),
  );
  const isOldGlory = data.venueId === "oldglory";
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
    window.open(origin, "_blank", "noopener,noreferrer");
  }, [origin]);

  const claimGrade =
    data.feeHop.legs[0]?.note?.match(/claim_grade:\s*(\w+)/)?.[1] ?? null;
  const feeFace = useMemo(
    () =>
      feeFacePreferLive(
        feeFaceFromLegs(data.feeHop?.legs),
        data.lastQuote?.percentFee,
      ),
    [data.feeHop?.legs, data.lastQuote?.percentFee],
  );

  return (
    <div className="react-flow__node-trade venue-entry-door">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label || ENTRY_DOOR_MODULE.label}</div>
        <FeeFaceBadge face={feeFace} title="Door fee pack or live quote %" />
      </div>
      <div className="meta">
        {data.venueId === "peer"
          ? `≠ ProveX · door · Peer · ~3–5% then Liberty/bridge · not ProveX rails`
          : isOldGlory
            ? `Pulse-native bank · no CEX/ETH hop · ${data.venueLabel}`
            : isLiveQuote
              ? `live quote · ${data.venueLabel}`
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
      {data.lastQuote ? (
        <div
          className="hint quote-stamp"
          title={`quoted ${new Date(data.lastQuote.at).toLocaleString()}`}
        >
          last · {lastQuoteOneLiner(data.lastQuote)}
        </div>
      ) : null}
      <div
        className="hint truncate"
        title={origin}
      >{isTokensExpress ? "blocked from desk · " : ""}
        {isTokensExpress ? "tokensex.link 403" : `reachable · ${origin.replace(/^https:\/\//, "")}`}
      </div>
      {isRubic ? <RubicQuotePanel nodeId={id} data={data} /> : null}
      {isPulseSwapBridge ? <HyperlaneIgpPanel /> : null}
      {isChangeNow ? <ChangeNowQuotePanel nodeId={id} data={data} /> : null}
      <OnrampFeePanel nodeId={id} data={data} />
      {isDoorPackOnly ? (
        <DoorPackOnlyHint reason={doorPackReason} />
      ) : !isLiveQuote && !isPulseSwapBridge && !isTokensExpress ? (
        <div className="hint door-label">
          door · deep-link · fee pack manual · not in-module
        </div>
      ) : null}
      <div className="hint">{data.law || ENTRY_DOOR_MODULE.law}</div>
      <button type="button" className="nodrag primary" onClick={open}>
        Open {data.venueLabel}
      </button>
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