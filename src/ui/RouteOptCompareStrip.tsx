import { useMemo } from 'react';
import { useNodes } from '@xyflow/react';
import {
  libertyRubicDeskCompare,
  nineMmPulsexDeskCompare,
} from '../modules/route-opt';

/** Liberty vs Rubic + 9mm vs PulseX last-quote strips (read-only desk stamps). */
export function RouteOptCompareStrip() {
  const nodes = useNodes();
  const libertyRubic = useMemo(() => libertyRubicDeskCompare(nodes), [nodes]);
  const ninePulsex = useMemo(() => nineMmPulsexDeskCompare(nodes), [nodes]);

  const libertyBlock =
    !libertyRubic.liberty && !libertyRubic.rubic ? null : !libertyRubic.liberty ||
      !libertyRubic.rubic ? (
      <div className="hint" style={{ marginTop: 6 }}>
        Liberty vs Rubic: need both nodes quoted
      </div>
    ) : (
      <div className="route-opt-compare-grid">
        <div className="route-opt-compare-card">
          <div className="route-opt-compare-card-title">Liberty</div>
          <div>
            in {libertyRubic.liberty.amountIn} → out {libertyRubic.liberty.amountOut}
          </div>
          <div style={{ opacity: 0.75 }}>{libertyRubic.liberty.detail}</div>
        </div>
        <div className="route-opt-compare-card">
          <div className="route-opt-compare-card-title">Rubic</div>
          <div>
            in {libertyRubic.rubic.amountIn} → out {libertyRubic.rubic.amountOut}
          </div>
          <div style={{ opacity: 0.75 }}>{libertyRubic.rubic.detail}</div>
        </div>
      </div>
    );

  const dexEmpty = !ninePulsex.pulsex && !ninePulsex.nineMm;
  const dexPartial =
    !dexEmpty && (!ninePulsex.pulsex || !ninePulsex.nineMm);

  const dexBlock = dexEmpty ? (
    <div className="hint" style={{ marginTop: 6 }}>
      stamp PulseX + 9mm to compare
    </div>
  ) : dexPartial ? (
    <div className="hint" style={{ marginTop: 6 }}>
      9mm vs PulseX: need both DEX nodes quoted
    </div>
  ) : (() => {
    const px = ninePulsex.pulsex;
    const nm = ninePulsex.nineMm;
    if (!px || !nm) return null;
    return (
      <div className="route-opt-compare-grid">
        <div className="route-opt-compare-card">
          <div className="route-opt-compare-card-title">PulseX</div>
          <div>
            in {px.amountIn} → out {px.amountOut}
          </div>
          {px.venueId ? (
            <div style={{ opacity: 0.7 }}>stamp · {px.venueId}</div>
          ) : null}
        </div>
        <div className="route-opt-compare-card">
          <div className="route-opt-compare-card-title">9mm</div>
          <div>
            in {nm.amountIn} → out {nm.amountOut}
          </div>
          {nm.venueId ? (
            <div style={{ opacity: 0.7 }}>stamp · {nm.venueId}</div>
          ) : null}
        </div>
      </div>
    );
  })();

  if (!libertyBlock && dexEmpty) {
    return (
      <div className="hint" style={{ marginTop: 6 }}>
        stamp PulseX + 9mm to compare
      </div>
    );
  }
  if (!libertyBlock && !dexBlock) return null;
  return (
    <>
      {libertyBlock}
      {dexBlock}
    </>
  );
}
