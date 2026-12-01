/**
 * PCS-shaped canvas stage — glass-ring neon bubbles, drag, double-click pop.
 */
import { useEffect, useRef } from "react";
import { fmtChange, type BubbleCoin } from "../lib/bubbleFeed";
import { drawLetterLogo, getBubbleLogo } from "../lib/bubbleLogos";
import {
  BubbleSim,
  fitRadii,
  radiusForCategory,
  sizeCategoriesFor,
  type SizeCategory,
} from "../lib/bubbleSim";
import type { BubblesMetric } from "../modules/bubbles";

type Props = {
  coins: BubbleCoin[];
  metric: BubblesMetric;
  height?: number;
  fill?: boolean;
  onHover?: (coin: BubbleCoin | null) => void;
};

const GREEN = "#00ff88";
const RED = "#ff4444";

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function darken(hex: string, amount: number): string {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = Math.max(0, ((num >> 16) & 0xff) - amount * 255);
  const g = Math.max(0, ((num >> 8) & 0xff) - amount * 255);
  const b = Math.max(0, (num & 0xff) - amount * 255);
  return `rgb(${Math.floor(r)}, ${Math.floor(g)}, ${Math.floor(b)})`;
}

function lighten(hex: string, amount: number): string {
  const num = parseInt(hex.replace("#", ""), 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.min(255, ((num >> 16) & 0xff) + amount * 255);
  const g = Math.min(255, ((num >> 8) & 0xff) + amount * 255);
  const b = Math.min(255, (num & 0xff) + amount * 255);
  return `rgb(${Math.floor(r)}, ${Math.floor(g)}, ${Math.floor(b)})`;
}

function rgbToRgba(rgb: string, alpha: number): string {
  const m = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(rgb);
  if (!m) return rgb;
  return `rgba(${m[1]}, ${m[2]}, ${m[3]}, ${alpha})`;
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  radius: number,
  fontSizeRatio: number,
  color: string,
  width: number,
) {
  const maxWidth = radius * 1.65;
  const minSize = width <= 768 ? 9 : 8;
  let fontSize = Math.max(minSize, radius * fontSizeRatio);
  ctx.font = `bold ${Math.floor(fontSize)}px Arial, sans-serif`;
  while (fontSize > minSize && ctx.measureText(text).width > maxWidth) {
    fontSize -= 0.5;
    ctx.font = `bold ${Math.floor(fontSize)}px Arial, sans-serif`;
  }
  let display = text;
  if (ctx.measureText(display).width > maxWidth) {
    while (display.length > 1 && ctx.measureText(`${display}…`).width > maxWidth) {
      display = display.slice(0, -1);
    }
    if (display.length < text.length) display += "…";
  }
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(display, x, y);
}

export function BubblesStage({
  coins,
  metric,
  height = 640,
  fill,
  onHover,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef(new BubbleSim());
  const coinsRef = useRef(coins);
  const metricRef = useRef(metric);
  const catRef = useRef(new Map<string, SizeCategory>());
  const hoverIdRef = useRef<string | null>(null);
  const lastClickRef = useRef<{ id: string; at: number } | null>(null);
  const dragMoved = useRef(false);

  coinsRef.current = coins;
  metricRef.current = metric;

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const sim = simRef.current;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let raf = 0;
    let last = 0;
    let w = 0;
    let h = height;
    let dpr = 1;

    const syncItems = (preserve: boolean) => {
      const list = coinsRef.current;
      const cats = sizeCategoriesFor(list, metricRef.current);
      catRef.current = cats;
      const rawR = list.map((c) =>
        radiusForCategory(cats.get(c.id) ?? "small", w),
      );
      const fitted = fitRadii(rawR, w, h);
      sim.setBubbles(
        list.map((c, i) => ({ id: c.id, r: fitted[i] })),
        { keepMotion: preserve },
      );
      // Kick logo loads (no crossOrigin — CDNs omit ACAO).
      for (const c of list) getBubbleLogo(c.imageUrl);
    };

    const syncSize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(40, Math.floor(wrap.clientWidth));
      h = fill
        ? Math.max(40, Math.floor(wrap.clientHeight))
        : Math.max(40, height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      sim.resize(w, h);
      syncItems(true);
    };

    syncSize();
    const ro = new ResizeObserver(() => syncSize());
    ro.observe(wrap);

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const byId = new Map(coinsRef.current.map((c) => [c.id, c]));

      for (const n of sim.nodes) {
        const coin = byId.get(n.id);
        if (!coin) continue;
        const change = coin.changePct ?? 0;
        const color = change >= 0 ? GREEN : RED;
        const cat = catRef.current.get(n.id) ?? "small";

        ctx.beginPath();
        ctx.arc(n.x + 2, n.y + 2, n.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        let base = color;
        let center = color;
        let isRgb = false;
        if (cat === "small") {
          const lit = lighten(color, 0.3);
          if (lit && !lit.includes("NaN")) {
            base = lit;
            isRgb = true;
          }
        }
        if (cat === "large" || cat === "medium") {
          const lit = lighten(base, 0.4);
          if (lit && !lit.includes("NaN")) {
            center = lit;
            isRgb = true;
          }
        }
        const g = ctx.createRadialGradient(
          n.x,
          n.y,
          n.r * 0.3,
          n.x,
          n.y,
          n.r,
        );
        const dark = darken(base.startsWith("#") ? base : color, 0.5);
        g.addColorStop(
          0,
          isRgb ? rgbToRgba(center, 0.3) : hexToRgba(center, 0.3),
        );
        g.addColorStop(0.5, rgbToRgba(dark, 0.3));
        g.addColorStop(1, rgbToRgba(dark, 0.6));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = dpr >= 2 ? 1.25 : 2;
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r - 1, 0, Math.PI * 2);
        ctx.clip();

        const logoSize = n.r * 0.3;
        const logoY = n.y - n.r * 0.5;
        const logo = getBubbleLogo(coin.imageUrl);
        if (logo && logo.naturalWidth > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(n.x, logoY, logoSize, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(
            logo,
            n.x - logoSize,
            logoY - logoSize,
            logoSize * 2,
            logoSize * 2,
          );
          ctx.restore();
        } else {
          drawLetterLogo(ctx, coin.symbol, n.x, logoY, logoSize, color);
        }

        drawFittedText(
          ctx,
          coin.symbol,
          n.x,
          n.y + n.r * 0.1,
          n.r,
          0.3,
          "#ffffff",
          w,
        );
        drawFittedText(
          ctx,
          fmtChange(coin.changePct),
          n.x,
          n.y + n.r * 0.5,
          n.r,
          0.22,
          color,
          w,
        );
        ctx.restore();

        if (hoverIdRef.current === n.id || sim.dragId === n.id) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r + 2, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(255,255,255,0.35)";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    };

    const frame = (now: number) => {
      const dt = last ? now - last : 16.67;
      last = now;
      const ids = new Set(coinsRef.current.map((c) => c.id));
      if (
        sim.nodes.length !== coinsRef.current.length ||
        sim.nodes.some((n) => !ids.has(n.id))
      ) {
        syncItems(false);
      }
      sim.step(Math.min(dt, 50));
      draw();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const local = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const onDown = (e: PointerEvent) => {
      const { x, y } = local(e);
      const hit = sim.hitTest(x, y);
      if (!hit) return;
      const now = Date.now();
      const prev = lastClickRef.current;
      if (prev && prev.id === hit.id && now - prev.at < 320) {
        sim.pop(hit.id);
        lastClickRef.current = null;
        onHover?.(null);
        return;
      }
      lastClickRef.current = { id: hit.id, at: now };
      dragMoved.current = false;
      sim.startDrag(hit.id, x, y);
      canvas.setPointerCapture(e.pointerId);
      hoverIdRef.current = hit.id;
      onHover?.(coinsRef.current.find((c) => c.id === hit.id) ?? null);
    };
    const onMove = (e: PointerEvent) => {
      const { x, y } = local(e);
      if (sim.dragId) {
        dragMoved.current = true;
        sim.moveDrag(x, y);
        return;
      }
      const hit = sim.hitTest(x, y);
      const id = hit?.id ?? null;
      if (id !== hoverIdRef.current) {
        hoverIdRef.current = id;
        onHover?.(
          hit
            ? (coinsRef.current.find((c) => c.id === hit.id) ?? null)
            : null,
        );
      }
      canvas.style.cursor = hit ? "grab" : "default";
    };
    const onUp = (e: PointerEvent) => {
      const id = sim.dragId;
      const moved = dragMoved.current;
      sim.endDrag();
      if (id && !moved) {
        const coin = coinsRef.current.find((c) => c.id === id);
        // Wait out double-click window before opening chart
        window.setTimeout(() => {
          const last = lastClickRef.current;
          if (!last || last.id !== id) return;
          if (Date.now() - last.at < 280) return;
          if (coin) window.open(coin.dexUrl, "_blank", "noopener,noreferrer");
        }, 300);
      }
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      canvas.style.cursor = "default";
    };
    const onLeave = () => {
      if (!sim.dragId) {
        hoverIdRef.current = null;
        onHover?.(null);
      }
    };
    const onDbl = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const hit = sim.hitTest(e.clientX - rect.left, e.clientY - rect.top);
      if (hit) {
        sim.pop(hit.id);
        onHover?.(null);
      }
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("dblclick", onDbl);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("dblclick", onDbl);
    };
  }, [fill, height, onHover]);

  useEffect(() => {
    const sim = simRef.current;
    const cats = sizeCategoriesFor(coins, metric);
    catRef.current = cats;
    const w = sim.width || 800;
    const h = sim.height || 600;
    const rawR = coins.map((c) =>
      radiusForCategory(cats.get(c.id) ?? "small", w),
    );
    const fitted = fitRadii(rawR, w, h);
    sim.setBubbles(
      coins.map((c, i) => ({ id: c.id, r: fitted[i] })),
      { keepMotion: true },
    );
  }, [coins, metric]);

  return (
    <div
      className={`bubbles-stage${fill ? " bubbles-stage-fill" : ""}`}
      ref={wrapRef}
      style={fill ? { flex: 1, minHeight: 0 } : { height }}
    >
      <canvas ref={canvasRef} className="bubbles-canvas" />
    </div>
  );
}
