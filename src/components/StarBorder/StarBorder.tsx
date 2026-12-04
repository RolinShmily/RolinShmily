/**
 * StarBorder — adapted from React Bits (https://www.reactbits.dev/components/star-border)
 * Copyright (c) 2026 David Haz — MIT + Commons Clause License Condition v1.0.
 * See THIRD_PARTY_NOTICES.md.
 *
 * A bright star orbits a button's rounded-rect outline, trailing light and
 * stardust. Dependency-free: one Canvas2D pass traces the perimeter with a
 * proven parametric sampler; a CSS translucent ring supplies the resting track.
 */
import React, { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import "./StarBorder.css";

export type StarBorderHover = "lap" | "brighten" | "none";

export interface StarBorderProps {
  children?: ReactNode;
  href?: string;
  target?: string;
  rel?: string;
  title?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
  color?: string;
  /** Full orbit duration (s). */
  duration?: number;
  thickness?: number;
  rounding?: number;
  /** Trail length as a fraction of the perimeter. */
  trailLength?: number;
  stars?: number;
  glow?: number;
  hover?: StarBorderHover;
  /** Reduced-motion: render a static star instead of orbiting. */
  staticOnReduce?: boolean;
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  className?: string;
  style?: CSSProperties;
}

type Rgb = [number, number, number];

const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const rgba = (rgb: Rgb, a: number) =>
  `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${clamp(a, 0, 1).toFixed(3)})`;

let colorCtx: CanvasRenderingContext2D | null = null;

const toRgb = (color: string): Rgb => {
  colorCtx = colorCtx ?? document.createElement("canvas").getContext("2d");
  if (!colorCtx) return [247, 92, 126];
  colorCtx.fillStyle = "#000000";
  colorCtx.fillStyle = color;
  const value = String(colorCtx.fillStyle);
  if (value.startsWith("#")) {
    const hex = parseInt(value.slice(1, 7), 16);
    return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  }
  const parts = value.match(/[\d.]+/g)?.map(Number) ?? [247, 92, 126];
  return [parts[0] ?? 247, parts[1] ?? 92, parts[2] ?? 126];
};

/**
 * Point on the rounded-rect perimeter at parameter u in [0,1), starting at the
 * top-left straight edge. Mirrors the sampler used by SpecularButton.
 */
const perimeterPoint = (u: number, hw: number, hh: number, r: number): { x: number; y: number; nx: number; ny: number } => {
  const ix = Math.max(0, hw - r);
  const iy = Math.max(0, hh - r);
  const arc = (Math.PI / 2) * r;
  const q = ix + iy + arc;
  const total = Math.max(4 * q, 1e-4);
  let s = (((u % 1) + 1) % 1) * total;

  let sx = 1;
  let sy = 1;
  if (s > 3 * q) {
    s = 4 * q - s;
    sy = -1;
  } else if (s > 2 * q) {
    s -= 2 * q;
    sx = -1;
    sy = -1;
  } else if (s > q) {
    s = 2 * q - s;
    sx = -1;
  }

  let x = ix - (s - iy - arc);
  let y = hh;
  let nx = 0;
  let ny = -1;
  if (s <= iy) {
    x = hw;
    y = s;
    nx = 1;
    ny = 0;
  } else if (s <= iy + arc) {
    const a = (s - iy) / Math.max(r, 1e-4);
    x = ix + Math.cos(a) * r;
    y = iy + Math.sin(a) * r;
    nx = Math.cos(a);
    ny = Math.sin(a);
  }
  return { x: x * sx, y: y * sy, nx: nx * sx, ny: ny * sy };
};

/** Resting CSS track uses a solid ring. */
const StarBorder: React.FC<StarBorderProps> = ({
  children,
  href,
  target,
  rel,
  title,
  onClick,
  color = "#f75c7e",
  duration = 5,
  thickness = 1,
  rounding = 14,
  trailLength = 0.22,
  stars = 1,
  glow = 0.6,
  hover = "lap",
  staticOnReduce = true,
  backgroundColor = "#0d0d11",
  textColor = "#f4f4f5",
  borderColor = "rgba(255,255,255,0.14)",
  className = "",
  style,
}) => {
  const rootRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !canvas || !ctx) return undefined;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const startAt = reduce && staticOnReduce ? 0.12 : 0;
    let head = startAt;
    let last = performance.now();
    let raf = 0;
    let alive = true;
    let running = false;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const rgb = toRgb(color);

    const resize = () => {
      width = Math.max(1, root.offsetWidth);
      height = Math.max(1, root.offsetHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pad = Math.max(18, 8 + 18 * glow);
      canvas.width = Math.round((width + pad * 2) * dpr);
      canvas.height = Math.round((height + pad * 2) * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(-pad, -pad, width + pad * 2, height + pad * 2);
    };
    resize();
    const pad = () => Math.max(18, 8 + 18 * glow);

    const drawOnce = () => {
      const p = pad();
      ctx.clearRect(-p, -p, width + p * 2, height + p * 2);
      const hw = width / 2 - thickness;
      const hh = height / 2 - thickness;
      const r = Math.max(0, Math.min(rounding - thickness / 2, hw, hh));

      const n = Math.max(1, Math.round(stars));
      for (let k = 0; k < n; k++) {
        const phase = (head + k / n) % 1;
        const trail = trailLength;

        // trailing streak
        const steps = 34;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const u = phase - trail * t;
          const p0 = perimeterPoint(u, hw, hh, r);
          const alpha = (1 - t) ** 2;
          const headGain = 1 - u * 0; // keep strength even around corners
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          const p1 = perimeterPoint(u - trail * 0.01, hw, hh, r);
          ctx.lineTo(p1.x, p1.y);
          ctx.strokeStyle = rgba(rgb, alpha * 0.5 * (0.35 + glow * 0.65) * headGain);
          ctx.lineWidth = thickness + 4 * glow * alpha;
          ctx.lineCap = "round";
          ctx.stroke();
        }

        // head glow + core
        const hp = perimeterPoint(phase, hw, hh, r);
        const reach = (7 + 15 * glow) * (reduce && staticOnReduce ? 1.1 : 1);
        const bloom = ctx.createRadialGradient(hp.x, hp.y, 0, hp.x, hp.y, reach);
        bloom.addColorStop(0, rgba(rgb, 0.8));
        bloom.addColorStop(0.35, rgba(rgb, 0.25));
        bloom.addColorStop(1, rgba(rgb, 0));
        ctx.fillStyle = bloom;
        ctx.fillRect(hp.x - reach, hp.y - reach, reach * 2, reach * 2);
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 1.3 + thickness * 0.5, 0, TAU);
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      head = (head + dt / duration) % 1;
      drawOnce();
      if (running) raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running || reduce) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) start();
      else stop();
    });
    io.observe(root);

    // Hover-controlled motion: orbit while hovered or focused, freeze otherwise.
    const onEnter = start;
    const onLeave = () => stop();

    if (hover === "none") {
      start();
    } else {
      root.addEventListener("pointerenter", onEnter);
      root.addEventListener("focusin", onEnter);
      root.addEventListener("pointerleave", onLeave);
      root.addEventListener("focusout", onLeave);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(root);

    // Paint once regardless (static star) so the canvas is never empty.
    drawOnce();

    return () => {
      alive = false;
      stop();
      io.disconnect();
      ro.disconnect();
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("focusin", onEnter);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("focusout", onLeave);
    };
  }, [color, duration, thickness, rounding, trailLength, stars, glow, hover, staticOnReduce]);

  const activeHover = hover === "none" ? "none" : hover === "brighten" ? "brighten" : "lap";
  const cls = `star-border star-border--${activeHover}${className ? ` ${className}` : ""}`;
  const vars = {
    "--sb-surface": backgroundColor,
    "--sb-text": textColor,
    "--sb-track": borderColor,
    "--sb-radius": `${rounding}px`,
    "--sb-thickness": `${thickness}px`,
  } as CSSProperties;

  const content = (
    <>
      <canvas ref={canvasRef} className="star-border__fx" aria-hidden="true" />
      <span className="star-border__content">{children}</span>
    </>
  );

  if (href) {
    return (
      <a
        ref={(el) => {
          rootRef.current = el;
        }}
        href={href}
        target={target}
        rel={rel}
        title={title}
        onClick={onClick}
        className={cls}
        style={{ ...vars, ...style }}
      >
        {content}
      </a>
    );
  }
  return (
    <button
      ref={(el) => {
        rootRef.current = el;
      }}
      type="button"
      onClick={onClick}
      title={title}
      className={cls}
      style={{ ...vars, ...style }}
    >
      {content}
    </button>
  );
};

export default StarBorder;