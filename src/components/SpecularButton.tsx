import React, { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * SpecularButton — Optical perimeter rim-light button/link inspired by React Bits SpecularButton.
 *
 * Uses a high-DPI 2D canvas overlay (zero extra WebGL contexts) to trace the exact
 * rounded-rectangle perimeter specular streak (key lobe + opposite back lobe) and
 * soft entry-point pool reacting smoothly to cursor proximity (up to 240px).
 */
export interface SpecularButtonProps {
  children: ReactNode;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
  title?: string;
  "aria-label"?: string;
  variant?: "glass" | "cta";
  radius?: number;
  proximity?: number;
  /**
   * When false (default) the highlight is locked to `aim` and never follows the
   * pointer — the page's motion budget belongs to the backgrounds and text.
   */
  trackPointer?: boolean;
  /** Perimeter position (0–1) of the locked specular streak. */
  aim?: number;
  className?: string;
  style?: CSSProperties;
  type?: "button" | "submit" | "reset";
}

const PAD = 18;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const roundedRectPoint = (u: number, hw: number, hh: number, r: number): [number, number] => {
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
  if (s <= iy) {
    x = hw;
    y = s;
  } else if (s <= iy + arc) {
    const a = (s - iy) / Math.max(r, 1e-4);
    x = ix + Math.cos(a) * r;
    y = iy + Math.sin(a) * r;
  }
  return [x * sx, y * sy];
};

const loopPos = (x: number, y: number, hw: number, hh: number, r: number) => {
  const ix = Math.max(0, hw - r);
  const iy = Math.max(0, hh - r);
  const arc = (Math.PI / 2) * r;
  const q = ix + iy + arc;
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const qx = ax - ix;
  const qy = ay - iy;
  let s: number;
  if (qx > 0 && qy > 0) s = iy + Math.atan2(qy, qx) * r;
  else if (qx > qy) s = Math.min(ay, iy);
  else s = iy + arc + ix - Math.min(ax, ix);
  if (x < 0) s = y >= 0 ? 2 * q - s : 2 * q + s;
  else if (y < 0) s = 4 * q - s;
  return (((s / Math.max(4 * q, 1e-4)) % 1) + 1) % 1;
};

export const SpecularButton: React.FC<SpecularButtonProps> = ({
  children,
  href,
  target,
  rel,
  onClick,
  title,
  "aria-label": ariaLabel,
  variant = "glass",
  radius = 999,
  proximity = 240,
  trackPointer = false,
  aim = 0.14,
  className = "",
  style,
  type = "button",
}) => {
  const hostRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let raf = 0;
    let visible = true;
    let width = 1;
    let height = 1;
    let dpr = 1;

    const ptr = { x: 0, y: 0, known: false };
    const lockedLevel = 0.46;
    const state = {
      spot: trackPointer ? 0.14 : aim,
      level: trackPointer ? 0.28 : lockedLevel,
      targetSpot: trackPointer ? 0.14 : aim,
      targetLevel: trackPointer ? 0.28 : lockedLevel,
      hovering: false,
    };

    const syncSize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round((width + PAD * 2) * dpr);
      const ch = Math.round((height + PAD * 2) * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      draw();
    };

    const draw = () => {
      const isInk = document.documentElement.classList.contains("ink-mode");
      const hw = width / 2;
      const hh = height / 2;
      const r = Math.min(radius, hw, hh);
      const cx = hw + PAD;
      const cy = hh + PAD;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width + PAD * 2, height + PAD * 2);

      const lineRGB =
        variant === "cta"
          ? isInk
            ? "248, 244, 236"
            : "244, 244, 245"
          : isInk
            ? "155, 74, 82"
            : "255, 255, 255";
      const baseAlpha = variant === "cta" ? (isInk ? 0.18 : 0.25) : isInk ? 0.18 : 0.14;
      const baseStroke = isInk ? `rgba(54, 47, 42, ${baseAlpha})` : `rgba(255, 255, 255, ${baseAlpha})`;

      // Base crisp hairline rim
      ctx.beginPath();
      ctx.roundRect(PAD + 0.5, PAD + 0.5, width - 1, height - 1, r);
      ctx.strokeStyle = baseStroke;
      ctx.lineWidth = 1;
      ctx.stroke();

      const level = state.level;
      if (level <= 0.02) return;

      // Key & opposite specular streaks traced along perimeter
      const drawArc = (centerU: number, strength: number) => {
        const samples = 28;
        const span = 0.17;
        for (let i = 0; i < samples; i++) {
          const t0 = -span + (2 * span * i) / samples;
          const t1 = -span + (2 * span * (i + 1)) / samples;
          const tm = (t0 + t1) * 0.5;
          const falloff = Math.pow(Math.max(0, Math.cos((tm / span) * (Math.PI / 2))), 2.2);
          const alpha = clamp(falloff * strength * level, 0, 0.95);
          if (alpha < 0.015) continue;
          const [x0, y0] = roundedRectPoint(centerU + t0, hw - 0.5, hh - 0.5, Math.max(0, r - 0.5));
          const [x1, y1] = roundedRectPoint(centerU + t1, hw - 0.5, hh - 0.5, Math.max(0, r - 0.5));
          ctx.beginPath();
          ctx.moveTo(cx + x0, cy + y0);
          ctx.lineTo(cx + x1, cy + y1);
          ctx.strokeStyle = `rgba(${lineRGB}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.35 + falloff * 0.8;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      };

      drawArc(state.spot, 0.92);
      drawArc(state.spot + 0.5, 0.42);

      // Soft entry light pool clipped inside the pill
      const [ex, ey] = roundedRectPoint(state.spot, hw, hh, r);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(PAD, PAD, width, height, r);
      ctx.clip();
      const grad = ctx.createRadialGradient(cx + ex, cy + ey, 0, cx + ex, cy + ey, Math.max(width * 0.6, 70));
      const poolAlpha = (variant === "cta" ? 0.22 : 0.16) * level;
      grad.addColorStop(0, `rgba(${lineRGB}, ${poolAlpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${lineRGB}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(PAD, PAD, width, height);
      ctx.restore();
    };

    let last = 0;
    const tick = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000 || 0.016));
      last = now;

      if (ptr.known) {
        const rect = host.getBoundingClientRect();
        const lx = ptr.x - (rect.left + rect.width / 2);
        const ly = ptr.y - (rect.top + rect.height / 2);
        const dx = Math.max(Math.abs(lx) - rect.width / 2, 0);
        const dy = Math.max(Math.abs(ly) - rect.height / 2, 0);
        const dist = Math.hypot(dx, dy);
        const prox = clamp(1 - dist / proximity, 0, 1);
        state.targetLevel = 0.26 + prox * prox * 0.74;
        if (prox > 0.02) {
          const hw = rect.width / 2;
          const hh = rect.height / 2;
          state.targetSpot = loopPos(lx, ly, hw, hh, Math.min(radius, hw, hh));
        }
      } else {
        state.targetLevel = 0.26;
      }

      // Shortest circular wrap for spot
      let diff = state.targetSpot - state.spot;
      if (diff > 0.5) diff -= 1;
      if (diff < -0.5) diff += 1;
      const ease = 1 - Math.exp(-dt * 12);
      state.spot = (((state.spot + diff * ease) % 1) + 1) % 1;
      state.level += (state.targetLevel - state.level) * (1 - Math.exp(-dt * 9));

      draw();

      if (Math.abs(diff) > 0.001 || Math.abs(state.targetLevel - state.level) > 0.004) {
        raf = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (raf || !visible || reduced) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.known = true;
      wake();
    };

    const onLeave = () => {
      ptr.known = false;
      wake();
    };

    const ro = new ResizeObserver(syncSize);
    ro.observe(host);
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) draw();
    });
    io.observe(host);

    const mo = new MutationObserver(() => draw());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    if (trackPointer) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    syncSize();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [radius, proximity, variant, trackPointer, aim]);

  const cls = `specular-btn specular-btn--${variant}${className ? ` ${className}` : ""}`;
  const inner = (
    <>
      <canvas ref={canvasRef} className="specular-btn__canvas" aria-hidden="true" />
      <span className="specular-btn__content">{children}</span>
    </>
  );

  if (href) {
    return (
      <a
        ref={(el) => {
          hostRef.current = el;
        }}
        href={href}
        target={target}
        rel={rel}
        onClick={onClick}
        title={title}
        aria-label={ariaLabel}
        className={cls}
        style={style}
      >
        {inner}
      </a>
    );
  }

  return (
    <button
      ref={(el) => {
        hostRef.current = el;
      }}
      type={type}
      onClick={onClick}
      title={title}
      aria-label={ariaLabel}
      className={cls}
      style={style}
    >
      {inner}
    </button>
  );
};

export default SpecularButton;
