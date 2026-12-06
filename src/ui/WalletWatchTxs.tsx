import { useState } from "react";
import { PULSECHAIN } from "../modules/pulsechain";
import {
  explorerTxUrl,
  type BlockscoutTokenTransferRow,
  type BlockscoutTxRow,
} from "../lib/blockscout";

type Props = {
  txs: BlockscoutTxRow[];
  xfers: BlockscoutTokenTransferRow[];
  xferHasMore?: boolean;
  xferMoreDone?: boolean;
  onLoadMoreXfers?: () => void;
};

/** hours-020: dust inbound never becomes clipboard “To”. */
export function copyCounterpartyAsTo(
  counterparty: string | undefined,
  dustSuspect: boolean | undefined,
): { ok: true } | { ok: false; reason: string } {
  if (dustSuspect) {
    return {
      ok: false,
      reason: "Dust/poison inbound — will not copy as To",
    };
  }
  const a = counterparty?.trim() ?? "";
  if (!/^0x[a-fA-F0-9]{40}$/.test(a)) {
    return { ok: false, reason: "No counterparty address" };
  }
  if (/^0x0{40}$/i.test(a)) {
    return { ok: false, reason: "Zero address on a mint or burn" };
  }
  return { ok: true };
}

export function WalletWatchTxs({
  txs,
  xfers,
  xferHasMore = false,
  xferMoreDone = false,
  onLoadMoreXfers,
}: Props) {
  const [copyMsg, setCopyMsg] = useState<string | null>(null);

  async function onCopyAsTo(x: BlockscoutTokenTransferRow) {
    const gate = copyCounterpartyAsTo(x.counterparty, x.dustSuspect);
    if (!gate.ok) {
      setCopyMsg(gate.reason);
      return;
    }
    try {
      await navigator.clipboard.writeText(x.counterparty);
      setCopyMsg("Copied counterparty");
    } catch {
      setCopyMsg("Clipboard blocked");
    }
  }

  return (
    <>
      {txs.length > 0 ? (
        <div className="ww-txs">
          {txs.map((t) => (
            <a
              key={t.hash}
              href={explorerTxUrl(PULSECHAIN.explorer, t.hash)}
              target="_blank"
              rel="noreferrer"
            >
              {t.short}
              {t.timestamp && (
                <> · <time dateTime={t.timestamp}>{t.timestamp.slice(0, 16).replace("T", " ")} UTC</time></>
              )}
            </a>
          ))}
        </div>
      ) : null}
      {xfers.length > 0 || xferHasMore ? (
        <div className="ww-xfers-wrap">
          <div className="ww-xfer-note">
            NFT xfers skipped · tiny ↓ inbound = dust/poison bait — Copy as To
            stays blocked on dust
          </div>
          {copyMsg ? <div className="ww-xfer-copy-msg hint">{copyMsg}</div> : null}
          <div className="ww-xfers">
            {xfers.map((x) => (
              <div
                key={`${x.hash}-${x.tokenAddress}-${x.direction}`}
                className={`ww-xfer-row${x.dustSuspect ? " dust" : ""}`}
              >
                <a
                  className={`ww-xfer ${x.direction}${x.dustSuspect ? " dust" : ""}`}
                  href={explorerTxUrl(PULSECHAIN.explorer, x.hash)}
                  target="_blank"
                  rel="noreferrer"
                  title={
                    x.dustSuspect
                      ? `Dust/poison bait · do not copy ${x.counterparty || "sender"} as To · ${x.hash}`
                      : x.hash
                  }
                >
                  <span className="dir">{x.direction === "in" ? "↓" : "↑"}</span>
                  <span className="sym">{x.symbol}</span>
                  <span className="amt">{x.amountLabel}</span>
                  {x.dustSuspect ? (
                    <span className="dust-tag">dust</span>
                  ) : null}
                </a>
                <button
                  type="button"
                  className="ww-xfer-as-to"
                  disabled={!copyCounterpartyAsTo(x.counterparty, x.dustSuspect).ok}
                  title={
                    x.dustSuspect
                      ? "Blocked — dust/poison inbound"
                      : /^0x0{40}$/i.test(x.counterparty) ? "Zero address on a mint or burn" : "Copy counterparty as To"
                  }
                  onClick={() => void onCopyAsTo(x)}
                >
                  As To
                </button>
              </div>
            ))}
          </div>
          {xferHasMore && !xferMoreDone && onLoadMoreXfers ? (
            <button
              type="button"
              className="ww-xfer-more"
              onClick={() => void onLoadMoreXfers()}
            >
              more tokentx (page 2)
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
