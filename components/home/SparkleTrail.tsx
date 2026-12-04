"use client";

import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
  color: string;
  kind: "star" | "dot";
};

function drawFourPointStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.28;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export function SparkleTrail({ reducedMotion, rubyMode }: { reducedMotion: boolean; rubyMode: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const particles: Particle[] = [];
    let w = window.innerWidth;
    let h = window.innerHeight;
    let lastX = -999;
    let lastY = -999;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const colorsAqua = ["#ffffff", "#6ce4ff", "#008cff", "#c7f2ff"];
    const colorsRuby = ["#ffffff", "#ff8ba3", "#e0142c", "#ffd6e0"];

    const spawn = (x: number, y: number, count: number, burst = false, forceRuby = rubyMode) => {
      const palette = forceRuby ? colorsRuby : colorsAqua;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = burst ? 1.4 + Math.random() * 4.4 : 0.3 + Math.random() * 1.1;
        particles.push({
          x: x + (Math.random() - 0.5) * (burst ? 10 : 6),
          y: y + (Math.random() - 0.5) * (burst ? 10 : 6),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (burst ? 1.1 : 0.35),
          size: burst ? 5 + Math.random() * 8 : 3.5 + Math.random() * 5.5,
          life: 0,
          maxLife: burst ? 36 + Math.random() * 24 : 24 + Math.random() * 16,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.16,
          color: palette[Math.floor(Math.random() * palette.length)],
          kind: Math.random() > 0.3 ? "star" : "dot"
        });
      }
      if (particles.length > 140) particles.splice(0, particles.length - 140);
    };

    const onMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      if (dist < 14) return;
      lastX = e.clientX;
      lastY = e.clientY;
      spawn(e.clientX, e.clientY, 2, false);
    };

    const onBurst = (e: Event) => {
      const detail = (e as CustomEvent<{ x?: number; y?: number; ruby?: boolean }>).detail;
      spawn(detail?.x ?? w * 0.5, detail?.y ?? h * 0.45, 18, true, detail?.ruby ?? rubyMode);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("mbf-sparkle-burst", onBurst);

    let raf = 0;
    const loop = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.045;
        p.rot += p.vrot;
        const alpha = 1 - p.life / p.maxLife;
        const scale = alpha * (0.65 + Math.sin((p.life / p.maxLife) * Math.PI) * 0.55);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = alpha * 0.92;
        ctx.fillStyle = p.color;
        ctx.shadowColor = rubyMode ? "rgba(224,20,44,0.55)" : "rgba(0,140,255,0.55)";
        ctx.shadowBlur = 6;
        if (p.kind === "star") {
          drawFourPointStar(ctx, p.size * scale);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.35 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("mbf-sparkle-burst", onBurst);
    };
  }, [reducedMotion, rubyMode]);

  if (reducedMotion) return null;

  return <canvas ref={canvasRef} className="y2k-sparkles" aria-hidden="true" />;
}
