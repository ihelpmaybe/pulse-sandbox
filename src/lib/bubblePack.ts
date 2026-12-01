/**
 * Lightweight circle pack for crypto bubbles — no d3.
 * Area ∝ sizeValue; soft collide + center pull.
 */

export type PackedBubble<T> = T & {
  x: number;
  y: number;
  r: number;
};

export function packBubbles<T extends { sizeValue: number }>(
  items: T[],
  width: number,
  height: number,
  opts?: { minR?: number; maxR?: number; ticks?: number },
): PackedBubble<T>[] {
  if (!items.length || width < 40 || height < 40) return [];

  const minR = opts?.minR ?? 14;
  const maxR = opts?.maxR ?? Math.min(width, height) * 0.18;
  const ticks = opts?.ticks ?? 160;
  const maxSize = Math.max(...items.map((i) => i.sizeValue), 1);

  const nodes: PackedBubble<T>[] = items.map((item, i) => {
    const r = Math.max(
      minR,
      Math.min(maxR, Math.sqrt(item.sizeValue / maxSize) * maxR),
    );
    const angle = (i / Math.max(items.length, 1)) * Math.PI * 2;
    const orbit = Math.min(width, height) * 0.12;
    return {
      ...item,
      r,
      x: width / 2 + Math.cos(angle) * orbit,
      y: height / 2 + Math.sin(angle) * orbit * 0.85,
    };
  });

  const cx = width / 2;
  const cy = height / 2;

  for (let t = 0; t < ticks; t++) {
    const cool = 1 - t / ticks;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      a.x += (cx - a.x) * 0.02 * cool;
      a.y += (cy - a.y) * 0.02 * cool;

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        const minDist = a.r + b.r + 1.5;
        if (dist < 0.01) {
          dx = (Math.random() - 0.5) * 0.2;
          dy = (Math.random() - 0.5) * 0.2;
          dist = Math.hypot(dx, dy);
        }
        if (dist < minDist) {
          const push = ((minDist - dist) / dist) * 0.5 * cool;
          const ox = dx * push;
          const oy = dy * push;
          a.x -= ox;
          a.y -= oy;
          b.x += ox;
          b.y += oy;
        }
      }

      a.x = Math.min(width - a.r, Math.max(a.r, a.x));
      a.y = Math.min(height - a.r, Math.max(a.r, a.y));
    }
  }

  return nodes;
}
