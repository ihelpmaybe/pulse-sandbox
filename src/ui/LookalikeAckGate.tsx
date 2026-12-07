/**
 * Hard gate: lookalike To must type middle digits before Confirm (hours-021).
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  addressDefenseHints,
  findLookalike,
  readTrustedDests,
  splitAddrForVerify,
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
  const [typedMid, setTypedMid] = useState("");
  const hit = useMemo(() => {
    const to = recipient?.trim() ?? "";
    if (!to) return null;
    const book = readTrustedDests().map((entry) => entry.address);
    if (fromAddress) book.push(fromAddress);
    return findLookalike(to, book);
  }, [fromAddress, recipient]);

  const parts = useMemo(
    () => (recipient ? splitAddrForVerify(recipient) : null),
    [recipient],
  );

  useEffect(() => {
    setTypedMid("");
  }, [recipient, hit?.trusted]);

  const lookalike = Boolean(hit);
  const fullAddress = hit?.edgesMatch === false;
  const expected = fullAddress ? parts?.checksum : parts?.mid;
  const midOk = Boolean(expected) && typedMid.trim().toLowerCase() === expected?.toLowerCase();
  const blocked = lookalike && !midOk;
  const tip = lookalike
    ? addressDefenseHints({
        recipient,
        fromAddress,
        includePoisonTip: false,
      }).find((h) => h.tone === "warn")
    : null;

  return (
    <>
      {lookalike && parts ? (
        <div
          className="hint warn lookalike-ack nodrag"
          data-lookalike-gate="typed-middle"
        >
          <div>
            Lookalike To — enter the <strong>{fullAddress ? "full address" : "middle digits"}</strong> from your intended destination to unlock confirm
            {tip ? ` — ${tip.text}` : ""}
          </div>
          <div className="lookalike-mid-row" aria-hidden>
            <span className="lookalike-edge">{parts.head}</span>
            <span className="lookalike-mid-mask">
              {"·".repeat(Math.min(parts.mid.length, 12))}
            </span>
            <span className="lookalike-edge">{parts.tail}</span>
          </div>
          <label className="lookalike-mid-label">
            {fullAddress ? "Full address" : "Middle"}
            <input
              className="lookalike-mid-input"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={typedMid}
              placeholder={fullAddress ? "0x…" : "paste or type middle hex"}
              onChange={(e) => setTypedMid(e.target.value.replace(/\s+/g, ""))}
            />
          </label>
          {typedMid && !midOk ? (
            <div className="lookalike-mid-miss">{fullAddress ? "Address" : "Middle"} does not match yet</div>
          ) : null}
        </div>
      ) : null}
      {children({ blocked, lookalike })}
    </>
  );
}
