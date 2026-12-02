/**
 * PCS-shaped bubble physics — soft drift, wall bounce, collide, drag/throw.
 */

export type SimBubble = {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dragging: boolean;
};

export class BubbleSim {
  nodes: SimBubble[] = [];
  width = 800;
  height = 600;
  friction = 0.98;
  bounce = 0.8;
  maxSpeed = 2.2;
  dragId: string | null = null;
  private dragOx = 0;
  private dragOy = 0;

  resize(width: number, height: number) {
    const pw = this.width || width;
    const ph = this.height || height;
    this.width = Math.max(40, width);
    this.height = Math.max(40, height);
    const sx = pw > 0 ? this.width / pw : 1;
    const sy = ph > 0 ? this.height / ph : 1;
    for (const n of this.nodes) {
      n.x *= sx;
      n.y *= sy;
      n.x = clamp(n.x, n.r, this.width - n.r);
      n.y = clamp(n.y, n.r, this.height - n.r);
    }
  }

  setBubbles(
    items: { id: string; r: number }[],
    opts?: { keepMotion?: boolean },
  ) {
    const prev = new Map(this.nodes.map((n) => [n.id, n]));
    const next: SimBubble[] = [];
    const placed: SimBubble[] = [];

    for (const item of items) {
      const old = prev.get(item.id);
      if (old && opts?.keepMotion !== false) {
        const n = { ...old, r: item.r, dragging: false };
        next.push(n);
        placed.push(n);
        continue;
      }
      const n: SimBubble = {
        id: item.id,
        r: item.r,
        x: 0,
        y: 0,
        vx: (Math.random() - 0.5) * 0.06,
        vy: (Math.random() - 0.5) * 0.06,
        dragging: false,
      };
      placeBubble(n, placed, this.width, this.height);
      next.push(n);
      placed.push(n);
    }
    this.nodes = next;
  }

  hitTest(x: number, y: number): SimBubble | null {
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i];
      if (Math.hypot(n.x - x, n.y - y) <= n.r) return n;
    }
    return null;
  }

  startDrag(id: string, x: number, y: number) {
    const n = this.nodes.find((b) => b.id === id);
    if (!n) return;
    this.dragId = id;
    n.dragging = true;
    this.dragOx = n.x - x;
    this.dragOy = n.y - y;
    n.vx = 0;
    n.vy = 0;
  }

  moveDrag(x: number, y: number) {
    if (!this.dragId) return;
    const n = this.nodes.find((b) => b.id === this.dragId);
    if (!n) return;
    const nx = x + this.dragOx;
    const ny = y + this.dragOy;
    n.vx = (nx - n.x) * 0.55;
    n.vy = (ny - n.y) * 0.55;
    n.x = nx;
    n.y = ny;
  }

  endDrag() {
    const n = this.nodes.find((b) => b.id === this.dragId);
    if (n) n.dragging = false;
    this.dragId = null;
  }

  pop(id: string) {
    this.nodes = this.nodes.filter((n) => n.id !== id);
    if (this.dragId === id) this.dragId = null;
  }

  step(dtMs: number) {
    const step = Math.min(Math.max(dtMs / (1000 / 60), 0), 2);
    const friction = Math.pow(this.friction, step);
    const now = Date.now();
    const w = this.width;
    const h = this.height;

    for (const n of this.nodes) {
      if (n.dragging) continue;
      n.x += n.vx * step;
      n.y += n.vy * step;
      n.vy += Math.sin(now * 0.001 + n.x * 0.01) * 0.01 * step;
      n.vx += Math.cos(now * 0.001 + n.y * 0.01) * 0.01 * step;
      n.vx *= friction;
      n.vy *= friction;
      const speed = Math.hypot(n.vx, n.vy);
      if (speed > this.maxSpeed) {
        n.vx = (n.vx / speed) * this.maxSpeed;
        n.vy = (n.vy / speed) * this.maxSpeed;
      }
      if (n.x - n.r < 0 || n.x + n.r > w) {
        n.vx *= -this.bounce;
        n.x = clamp(n.x, n.r, w - n.r);
      }
      if (n.y - n.r < 0 || n.y + n.r > h) {
        n.vy *= -this.bounce;
        n.y = clamp(n.y, n.r, h - n.r);
      }
    }

    resolveCollisions(this.nodes);

    for (const n of this.nodes) {
      if (n.dragging) continue;
      n.x = clamp(n.x, n.r, w - n.r);
      n.y = clamp(n.y, n.r, h - n.r);
    }
  }
}

function placeBubble(
  bubble: SimBubble,
  existing: SimBubble[],
  width: number,
  height: number,
) {
  const padding = 2;
  for (let attempt = 0; attempt < 50; attempt++) {
    const x =
      bubble.r + Math.random() * Math.max(1, width - bubble.r * 2);
    const y =
      bubble.r + Math.random() * Math.max(1, height - bubble.r * 2);
    const overlaps = existing.some((other) => {
      const dx = other.x - x;
      const dy = other.y - y;
      const minDist = other.r + bubble.r + padding;
      return dx * dx + dy * dy < minDist * minDist;
    });
    if (!overlaps) {
      bubble.x = x;
      bubble.y = y;
      return;
    }
  }
  bubble.x = clamp(width / 2, bubble.r, width - bubble.r);
  bubble.y = clamp(height / 2, bubble.r, height - bubble.r);
}

function resolveCollisions(nodes: SimBubble[]) {
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      const minDist = a.r + b.r;
      if (distSq === 0) {
        b.x += 0.6;
        continue;
      }
      if (distSq >= minDist * minDist) continue;
      const dist = Math.sqrt(distSq);
      const overlap = (minDist - dist) / 2;
      const nx = dx / dist;
      const ny = dy / dist;
      if (!a.dragging) {
        a.x -= nx * overlap;
        a.y -= ny * overlap;
      }
      if (!b.dragging) {
        b.x += nx * overlap;
        b.y += ny * overlap;
      }
      const relN = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (relN < 0) {
        const impulse = relN * 0.45;
        if (!a.dragging) {
          a.vx += impulse * nx;
          a.vy += impulse * ny;
        }
        if (!b.dragging) {
          b.vx -= impulse * nx;
          b.vy -= impulse * ny;
        }
      }
    }
  }
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

export type SizeCategory = "large" | "medium" | "small";

/** PCS size categories — market_cap mode sizes extremes of 24h movers. */
export function sizeCategoriesFor(
  coins: { id: string; changePct: number | null; sizeValue: number }[],
  metric: "market_cap" | "change_24h" | "volume",
): Map<string, SizeCategory> {
  const out = new Map<string, SizeCategory>();
  if (!coins.length) return out;

  const ordered = [...coins];
  if (metric === "market_cap") {
    ordered.sort((a, b) => (b.changePct ?? 0) - (a.changePct ?? 0));
  } else {
    ordered.sort((a, b) => b.sizeValue - a.sizeValue);
  }

  const last = ordered.length - 1;
  ordered.forEach((c, index) => {
    let cat: SizeCategory = "small";
    if (metric === "market_cap") {
      if (index < 3 || index >= last - 2) cat = "large";
      else if (index < 10 || (index >= last - 9 && index < last - 2))
        cat = "medium";
    } else if (index < 3) cat = "large";
    else if (index < 10) cat = "medium";
    out.set(c.id, cat);
  });
  return out;
}

export function radiusForCategory(
  cat: SizeCategory,
  width: number,
): number {
  const mobile = width <= 768;
  const small = width <= 480;
  if (small) {
    if (cat === "large") return 32;
    if (cat === "medium") return 28;
    return 24;
  }
  if (mobile) {
    if (cat === "large") return 42;
    if (cat === "medium") return 36;
    return 30;
  }
  if (cat === "large") return 90;
  if (cat === "medium") return 70;
  return 50;
}

export function fitRadii(radii: number[], width: number, height: number): number[] {
  if (!radii.length) return radii;
  const available = width * height * 0.52;
  const used = radii.reduce((s, r) => s + Math.PI * r * r, 0);
  if (used <= available || used <= 0) return radii;
  const minR = width <= 768 ? 18 : 28;
  const scale = Math.sqrt(available / used);
  return radii.map((r) => Math.max(minR, r * scale));
}
