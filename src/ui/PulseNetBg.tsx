import { useEffect, useRef } from "react";

type Dot = { x: number; y: number; vx: number; vy: number };

/** Soft node field behind the hero — same idea as pulsechain.com, no extra lib. */
export function PulseNetBg() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let dead = false;
    let raf = 0;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const dots: Dot[] = [];

    const fit = () => {
      const parent = canvas.parentElement;
      const w = parent?.clientWidth ?? 800;
      const h = parent?.clientHeight ?? 480;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(180, Math.max(48, Math.round((w * h) / 4600)));
      dots.length = 0;
      for (let i = 0; i < n; i++) {
        const angle = Math.random() * 2 * Math.PI;
        const radius = Math.sqrt(Math.random());
        dots.push({
          x: w * (0.5 + 0.49 * radius * Math.cos(angle)),
          y: h * (0.51 + 0.37 * radius * Math.sin(angle)),
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
        });
      }
    };

    const tick = () => {
      if (dead) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < 0 || d.x > w) d.vx *= -1;
        if (d.y < 0 || d.y > h) d.vy *= -1;
      }
      const reach = Math.min(176, w * 0.24);
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const a = dots[i];
          const b = dots[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist > reach) continue;
          const t = 1 - dist / reach;
          const hue = 188 + (110 * (a.x + b.x)) / (2 * w);
          ctx.strokeStyle = `hsla(${hue}, 90%, 67%, ${0.58 * t * t})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      for (const d of dots) {
        ctx.fillStyle = `hsla(${188 + 110 * d.x / w}, 95%, 74%, 0.85)`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!motion.matches) raf = window.requestAnimationFrame(tick);
    };

    const redraw = () => {
      window.cancelAnimationFrame(raf);
      fit();
      tick();
    };
    redraw();
    motion.addEventListener("change", redraw);
    const ro = new ResizeObserver(redraw);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    return () => {
      dead = true;
      window.cancelAnimationFrame(raf);
      ro.disconnect();
      motion.removeEventListener("change", redraw);
    };
  }, []);

  return <canvas className="pulse-net" ref={ref} aria-hidden="true" />;
}
