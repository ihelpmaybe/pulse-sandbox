/**
 * Rankings rail beside the bubble stage — fills widescreen like PulseSwap.
 */
import {
  bubblePaint,
  fmtChange,
  fmtCompactUsd,
  type BubbleCoin,
} from "../lib/bubbleFeed";

type Props = {
  coins: BubbleCoin[];
  activeId: string | null;
  onHover: (coin: BubbleCoin | null) => void;
};

function absChange(value: number | null): number {
  return value != null && Number.isFinite(value) ? Math.abs(value) : 0;
}

export function BubblesRankRail({ coins, activeId, onHover }: Props) {
  const ranked = [...coins].sort(
    (a, b) => absChange(b.changePct) - absChange(a.changePct),
  );

  return (
    <aside className="bubbles-rail">
      <div className="bubbles-rail-head">
        <strong>Movers</strong>
        <span>{ranked.length}</span>
      </div>
      <div className="bubbles-rail-list">
        {ranked.map((c, i) => {
          const paint = bubblePaint(c.changePct);
          const on = activeId === c.id;
          return (
            <button
              key={c.id}
              type="button"
              className={`bubbles-rail-row${on ? " on" : ""}`}
              onMouseEnter={() => onHover(c)}
              onMouseLeave={() => onHover(null)}
              onClick={() => {
                if (/^https?:\/\//i.test(c.dexUrl)) {
                  window.open(c.dexUrl, "_blank", "noopener,noreferrer");
                }
              }}
            >
              <span className="bubbles-rail-rank">{i + 1}</span>
              {c.imageUrl ? (
                <img src={c.imageUrl} alt="" width={18} height={18} />
              ) : (
                <span
                  className="bubbles-rail-dot"
                  style={{ background: paint.fill }}
                />
              )}
              <span className="bubbles-rail-sym">{c.symbol}</span>
              <span
                className="bubbles-rail-chg"
                style={{ color: paint.rim }}
              >
                {fmtChange(c.changePct)}
              </span>
              <span className="bubbles-rail-vol">
                {fmtCompactUsd(c.volumeUsd)}
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
