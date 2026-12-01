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

export function WalletWatchTxs({
  txs,
  xfers,
  xferHasMore = false,
  xferMoreDone = false,
  onLoadMoreXfers,
}: Props) {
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
            </a>
          ))}
        </div>
      ) : null}
      {xfers.length > 0 || xferHasMore ? (
        <div className="ww-xfers-wrap">
          <div className="ww-xfer-note">
            NFT xfers skipped · tiny ↓ inbound = dust/poison bait — never paste
            that sender as your next To
          </div>
          <div className="ww-xfers">
            {xfers.map((x) => (
              <a
                key={`${x.hash}-${x.tokenAddress}-${x.direction}`}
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
