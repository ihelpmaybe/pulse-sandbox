/**
 * Hard gate: lookalike To must be manually ack'd before Confirm.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  addressDefenseHints,
  findLookalike,
  readTrustedDests,
} from "../lib/addressDefense";

type Props = {
  recipient: string | null | undefined;
  fromAddress?: string | null;
  children: (args: {
    blocked: boolean;
    lookalike: boolean;
  }) => ReactNode;
};

export function LookalikeAckGate({
  recipient,
  fromAddress,
  children,
}: Props) {
  const [acked, setAcked] = useState(false);
  const book = useMemo(() => {
    const t = readTrustedDests().map((x) => x.address);
    if (fromAddress) t.push(fromAddress);
    return t;
  }, [fromAddress]);

  const hit = useMemo(() => {
    const to = recipient?.trim() ?? "";
    if (!to) return null;
    return findLookalike(to, book);
  }, [book, recipient]);

  useEffect(() => {
    setAcked(false);
  }, [recipient, hit?.trusted]);

  const lookalike = Boolean(hit);
  const blocked = lookalike && !acked;
  const tip = lookalike
    ? addressDefenseHints({
        recipient,
        fromAddress,
        includePoisonTip: false,
      }).find((h) => h.tone === "warn")
    : null;

  return (
    <>
      {lookalike ? (
        <label className="hint warn lookalike-ack nodrag">
          <input
            type="checkbox"
            checked={acked}
            onChange={(e) => setAcked(e.target.checked)}
          />{" "}
          I checked the middle digits
          {tip ? ` — ${tip.text}` : ""}
        </label>
      ) : null}
      {children({ blocked, lookalike })}
    </>
  );
}
