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

function withAlpha(cssColor: string, alpha: number): string {
  if (cssColor.startsWith("rgb(")) return rgbToRgba(cssColor, alpha);
  if (cssColor.startsWith("#") && cssColor.length >= 7) return hexToRgba(cssColor, alpha);
  return cssColor;
}

function visibleCoins(coins: BubbleCoin[], popped: Set<string>): BubbleCoin[] {
  const seen = new Set<string>();
  const out: BubbleCoin[] = [];
  for (const c of coins) {
    if (!c?.id || popped.has(c.id) || seen.has(c.id)) continue;
    seen.add(c.id);
    out.push(c);
  }
  return out;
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
  const coinByIdRef = useRef(new Map<string, BubbleCoin>());
  const metricRef = useRef(metric);
  const prevMetricRef = useRef(metric);
  const onHoverRef = useRef(onHover);
  const poppedIdsRef = useRef(new Set<string>());
  const catRef = useRef(new Map<string, SizeCategory>());
  const syncItemsRef = useRef<((preserve: boolean) => void) | null>(null);
  const hoverIdRef = useRef<string | null>(null);
  const lastClickRef = useRef<{ id: string; at: number } | null>(null);
  const dragMoved = useRef(false);

  coinsRef.current = coins;
  metricRef.current = metric;
  onHoverRef.current = onHover;
  coinByIdRef.current = new Map(coins.map((c) => [c.id, c]));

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
    let clickTimer: number | null = null;
    let downPos = { x: 0, y: 0 };

    const clearClickTimer = () => {
      if (clickTimer != null) {
        window.clearTimeout(clickTimer);
        clickTimer = null;
      }
    };

    const syncItems = (preserve: boolean) => {
      const list = visibleCoins(coinsRef.current, poppedIdsRef.current);
      const cats = sizeCategoriesFor(list, metricRef.current);
      catRef.current = cats;
      const rawR = list.map((c) =>
        radiusForCategory(cats.get(c.id) ?? "small", w),
      );
      const fitted = fitRadii(rawR, w, h);
      const maxR = Math.max(8, Math.min(w, h) * 0.45);
      sim.setBubbles(
        list.map((c, i) => {
          const r = fitted[i];
          return {
            id: c.id,
            r: Number.isFinite(r) ? Math.max(8, Math.min(r, maxR)) : 18,
          };
        }),
        { keepMotion: preserve },
      );
      // Kick logo loads (no crossOrigin — CDNs omit ACAO).
      for (const c of list) getBubbleLogo(c.imageUrl);
    };
    syncItemsRef.current = syncItems;

    const syncSize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(40, Math.floor(wrap.clientWidth));
      h = fill
        ? Math.max(40, Math.floor(wrap.clientHeight))
        : Math.max(40, Number.isFinite(height) ? height : 640);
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
      const byId = coinByIdRef.current;

      for (const n of sim.nodes) {
        if (
          !Number.isFinite(n.x) ||
          !Number.isFinite(n.y) ||
          !Number.isFinite(n.r) ||
          n.r <= 1
        ) {
          continue;
        }
        const coin = byId.get(n.id);
        if (!coin) continue;
        const change =
          coin.changePct != null && Number.isFinite(coin.changePct)
            ? coin.changePct
            : 0;
        const color = change >= 0 ? GREEN : RED;
        const cat = catRef.current.get(n.id) ?? "small";

        ctx.beginPath();
        ctx.arc(n.x + 2, n.y + 2, n.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        let center = color;
        if (cat === "small") {
          const lit = lighten(color, 0.3);
          if (lit && !lit.includes("NaN")) center = lit;
        } else {
          const lit = lighten(color, 0.4);
          if (lit && !lit.includes("NaN")) center = lit;
        }
        const g = ctx.createRadialGradient(
          n.x,
          n.y,
          n.r * 0.3,
          n.x,
          n.y,
          n.r,
        );
        const dark = darken(color, 0.5);
        g.addColorStop(0, withAlpha(center, 0.3));
        g.addColorStop(0.5, rgbToRgba(dark, 0.3));
        g.addColorStop(1, rgbToRgba(dark, 0.6));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = dpr >= 2 ? 1.25 : 2;
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.arc(n.x, n.y, Math.max(1, n.r - 1), 0, Math.PI * 2);
        ctx.clip();

        const logoSize = Math.max(2, n.r * 0.3);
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
      const expected = visibleCoins(coinsRef.current, poppedIdsRef.current);
      const ids = new Set(expected.map((c) => c.id));
      if (
        sim.nodes.length !== expected.length ||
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

    const popBubble = (id: string) => {
      clearClickTimer();
      poppedIdsRef.current.add(id);
      sim.pop(id);
      lastClickRef.current = null;
      if (hoverIdRef.current === id) hoverIdRef.current = null;
      onHoverRef.current?.(null);
    };

    const onDown = (e: PointerEvent) => {
      const { x, y } = local(e);
      const hit = sim.hitTest(x, y);
      if (!hit) return;
      const now = Date.now();
      const prev = lastClickRef.current;
      if (prev && prev.id === hit.id && now - prev.at < 320) {
        popBubble(hit.id);
        return;
      }
      clearClickTimer();
      lastClickRef.current = { id: hit.id, at: now };
      downPos = { x, y };
      dragMoved.current = false;
      sim.startDrag(hit.id, x, y);
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* ignore synthetic pointer events */
      }
      hoverIdRef.current = hit.id;
      onHoverRef.current?.(coinByIdRef.current.get(hit.id) ?? null);
    };
    const onMove = (e: PointerEvent) => {
      const { x, y } = local(e);
      if (sim.dragId) {
        if (Math.hypot(x - downPos.x, y - downPos.y) > 4) {
          dragMoved.current = true;
        }
        sim.moveDrag(x, y);
        return;
      }
      const hit = sim.hitTest(x, y);
      const id = hit?.id ?? null;
      if (id !== hoverIdRef.current) {
        hoverIdRef.current = id;
        onHoverRef.current?.(
          hit ? (coinByIdRef.current.get(hit.id) ?? null) : null,
        );
      }
      canvas.style.cursor = hit ? "grab" : "default";
    };
    const onUp = (e: PointerEvent) => {
      const id = sim.dragId;
      const moved = dragMoved.current;
      sim.endDrag();
      if (id && !moved) {
        const coin = coinByIdRef.current.get(id);
        clearClickTimer();
        // Wait out double-click window before opening chart
        clickTimer = window.setTimeout(() => {
          clickTimer = null;
          const prev = lastClickRef.current;
          if (!prev || prev.id !== id) return;
          if (poppedIdsRef.current.has(id)) return;
          if (Date.now() - prev.at < 280) return;
          if (coin && /^https?:\/\//i.test(coin.dexUrl)) {
            window.open(coin.dexUrl, "_blank", "noopener,noreferrer");
          }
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
        onHoverRef.current?.(null);
      }
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);

    return () => {
      clearClickTimer();
      cancelAnimationFrame(raf);
      ro.disconnect();
      syncItemsRef.current = null;
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [fill, height]);

  useEffect(() => {
    if (prevMetricRef.current !== metric) {
      prevMetricRef.current = metric;
      poppedIdsRef.current.clear();
    }
    syncItemsRef.current?.(true);
  }, [coins, metric]);

  return (
    <div
      className={`bubbles-stage${fill ? " bubbles-stage-fill" : ""}`}
      ref={wrapRef}
      style={
        fill
          ? { flex: 1, minHeight: 0, background: "#000" }
          : { height, background: "#000" }
      }
    >
      <canvas ref={canvasRef} className="bubbles-canvas" />
    </div>
  );
}
