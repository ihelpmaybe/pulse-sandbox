import { useId } from "react";
import type { TapeBar } from "../lib/tapeFeed";

export type TapeDraw = "line" | "candle";

function candleBars(bars: TapeBar[], max: number): TapeBar[] {
  if (bars.length <= max) return bars;
  const size = Math.ceil(bars.length / max);
  const out: TapeBar[] = [];
  for (let i = 0; i < bars.length; i += size) {
    const slice = bars.slice(i, i + size);
    out.push({
      t: slice[slice.length - 1].t,
      o: slice[0].o,
      h: Math.max(...slice.map((b) => b.h)),
      l: Math.min(...slice.map((b) => b.l)),
      c: slice[slice.length - 1].c,
    });
  }
  return out;
}

export function TapeChart({
  bars,
  draw,
  height = 72,
  color,
  markAtl = false,
}: {
  bars: TapeBar[];
  draw: TapeDraw;
  height?: number;
  color?: string;
  /** Draw a dashed line at the series low (ATL / range floor). */
  markAtl?: boolean;
}) {
  const gradId = useId().replace(/:/g, "");
  const w = 1000;
  const h = height;
  const maxCandles = height >= 280 ? 72 : height >= 160 ? 48 : 36;
  const shown = draw === "candle" ? candleBars(bars, maxCandles) : bars;
  if (shown.length < 2) {
    return <div className="tape-chart" />;
  }
  const hi = Math.max(...shown.map((b) => b.h));
  const lo = Math.min(...shown.map((b) => b.l));
  const span = hi - lo || Math.abs(hi) * 0.02 || 1;
  const y = (v: number) => 8 + (1 - (v - lo) / span) * (h - 16);
  const x = (i: number) => (i / (shown.length - 1)) * w;
  const up = shown[shown.length - 1].c >= shown[0].o;
  const tone = color ?? (up ? "#3dd68c" : "#ff5d73");
  const atlY = y(lo);

  if (draw === "line") {
    const raw = shown.map((b, i) => ({ x: x(i), y: y(b.c) }));
    const pts = raw.map((p, i) => {
      if (i === 0 || i === raw.length - 1 || raw.length < 8) return p;
      return { x: p.x, y: raw[i - 1].y * 0.22 + p.y * 0.56 + raw[i + 1].y * 0.22 };
    });
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    const curve = pts.length >= 60;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      if (!curve) {
        d += ` L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
        continue;
      }
      const c1x = p1.x + (p2.x - p0.x) / 6;
      const c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6;
      const c2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    return (
      <div className="tape-chart-wrap">
        <svg className="tape-chart" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={tone} stopOpacity="0.45" />
              <stop offset="1" stopColor={tone} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${d} L ${w} ${h} L 0 ${h} Z`} fill={`url(#${gradId})`} />
          <path d={d} fill="none" stroke={tone} strokeWidth="7" strokeOpacity="0.22" vectorEffect="non-scaling-stroke" />
          <path d={d} fill="none" stroke={tone} strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
          {markAtl ? (
            <line
              x1={0}
              x2={w}
              y1={atlY}
              y2={atlY}
              stroke="#fff"
              strokeOpacity="0.35"
              strokeDasharray="6 6"
              strokeWidth="1.2"
              vectorEffect="non-scaling-stroke"
            />
          ) : null}
        </svg>
        <span
          className="tape-dot"
          style={{ top: `${(last.y / h) * 100}%`, background: tone, boxShadow: `0 0 0 5px ${tone}33` }}
        />
      </div>
    );
  }

  const cw = w / shown.length;
  /* Featured charts get thicker bodies; tiles stay thin so wicks read */
  const featured = height >= 160;
  return (
    <svg className="tape-chart" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      {markAtl ? (
        <line
          x1={0}
          x2={w}
          y1={atlY}
          y2={atlY}
          stroke="#fff"
          strokeOpacity="0.35"
          strokeDasharray="6 6"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {shown.map((b, i) => {
        const green = b.c >= b.o;
        const ink = green ? "#3dd68c" : "#f07178";
        const bw = Math.max(
          featured ? 3.2 : 2.2,
          Math.min(featured ? 18 : 12, cw * (featured ? 0.58 : 0.48)),
        );
        const left = i * cw + (cw - bw) / 2;
        const mid = left + bw / 2;
        const top = y(Math.max(b.o, b.c));
        const bot = y(Math.min(b.o, b.c));
        const body = Math.max(featured ? 1.8 : 1.2, bot - top);
        const wick = featured ? 1.6 : 1.1;
        return (
          <g key={b.t}>
            <line
              x1={mid}
              x2={mid}
              y1={y(b.h)}
              y2={y(b.l)}
              stroke={ink}
              strokeWidth={wick}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <rect
              x={left}
              y={top}
              width={bw}
              height={body}
              fill={ink}
              stroke={ink}
              strokeWidth={0.6}
              rx="0.5"
            />
          </g>
        );
      })}
    </svg>
  );
}
