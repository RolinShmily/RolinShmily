/**
 * SlingButton — adapted from React Bits (https://www.reactbits.dev/micro/sling-button)
 * Copyright (c) 2026 David Haz — MIT + Commons Clause License Condition v1.0.
 * See THIRD_PARTY_NOTICES.md.
 *
 * Local modification: the original relies on motion/react and Hugeicons. This
 * dependency-free rewrite keeps the SVG tension band, pointer capture, pull
 * physics, armed threshold and WAAPI particle burst, using a hand-written
 * spring integrator instead of Motion's spring animation.
 */
import React, { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./SlingButton.css";

export type SlingAxis = "any" | "horizontal" | "vertical";

export interface SlingButtonProps {
  children?: ReactNode;
  onSend?: () => void;
  padColor?: string;
  iconColor?: string;
  accentColor?: string;
  wellColor?: string;
  bandColor?: string;
  size?: number;
  strokeWidth?: number;
  armAt?: number;
  maxPull?: number;
  launchSpeed?: number;
  recoil?: number;
  flight?: number;
  particles?: number;
  spread?: number;
  axis?: SlingAxis;
  tapSends?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

interface Sample {
  x: number;
  y: number;
  t: number;
}

interface Grip {
  id: number;
  startX: number;
  startY: number;
  scale: number;
  moved: boolean;
  hist: Sample[];
  rawOrigin: { x: number; y: number };
  slop: number;
}

const GAP = 4;
const SLOP = { fine: 4, coarse: 8 };
const FINGER_MAX = 3000;
const HAND_MAX = 6000;
const CANCEL = 0.5;
const POWER_CAP = 1.5;
const DOT_MS = 300;
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rubberband = (o: number, dim: number, c = 0.55) => (o * dim * c) / (dim + c * Math.abs(o));

const DefaultIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 19V5" />
    <path d="M5 12l7-7 7 7" />
  </svg>
);

const SlingButton: React.FC<SlingButtonProps> = ({
  children,
  onSend,
  padColor = "#f5f5f5",
  iconColor = "#18181b",
  accentColor = "#f5f5f5",
  wellColor = "#27272a",
  bandColor = "#52525b",
  size = 56,
  strokeWidth = 3,
  armAt = 48,
  maxPull = 160,
  launchSpeed = 2600,
  recoil = 0.2,
  flight = 120,
  particles = 14,
  spread = 60,
  axis = "any",
  tapSends = true,
  disabled = false,
  ariaLabel = "Send",
  className = "",
}) => {
  const R = maxPull;
  const ARM = Math.min(armAt, 0.8 * R);
  const wellR = size / 2 + GAP + strokeWidth;
  const padR = size / 2 - strokeWidth / 2;
  const arcR = wellR;
  const H = wellR + strokeWidth + 2;
  const DOT = Math.max(6, Math.round(size / 7));
  const count = Math.max(0, Math.round(particles));
  const [held, setHeld] = useState(false);
  const [armed, setArmed] = useState(false);
  const [sent, setSent] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const padRef = useRef<HTMLButtonElement>(null);
  const moveRef = useRef<HTMLSpanElement>(null);
  const fxRef = useRef<SVGGElement>(null);
  const bandRef = useRef<SVGPathElement>(null);
  const hotRef = useRef<SVGPathElement>(null);
  const arcRef = useRef<SVGCircleElement>(null);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const power = useRef(0);
  const iconRef = useRef<HTMLSpanElement>(null);
  const grip = useRef<Grip | null>(null);
  const dir = useRef({ ux: 0, uy: -1 });
  const pos = useRef({ x: 0, y: 0 });
  const springRaf = useRef(0);
  const armedRef = useRef(false);
  const dotPending = useRef(false);
  const dotTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const paintQueued = useRef(false);
  const skipClick = useRef(false);
  const reduce = useRef(typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const hintId = useId();

  const cancelSpring = () => {
    cancelAnimationFrame(springRaf.current);
    springRaf.current = 0;
  };

  const applyTransform = () => {
    const move = moveRef.current;
    if (move) move.style.transform = `translate(${pos.current.x}px, ${pos.current.y}px)`;
  };

  const launchDot = () => {
    dotPending.current = false;
    clearTimeout(dotTimer.current);
    const { ux, uy } = dir.current;
    relaxIcon();
    const base = Math.atan2(-uy, -ux);
    const cone = (spread * Math.PI) / 180;
    const push = 0.85 + 0.35 * power.current;
    dotRefs.current.forEach((dot, i) => {
      if (!dot) return;
      const lead = i === 0;
      const angle = base + (lead ? 0 : (Math.random() + Math.random() - 1) * (cone / 2));
      const cx = Math.cos(angle);
      const cy = Math.sin(angle);
      const reach = (lead ? flight : flight * (0.3 + Math.random())) * push;
      const drift = lead ? 0 : (Math.random() - 0.5) * flight * 0.4;
      const scale = lead ? 1 : 0.3 + Math.random() * 0.6;
      const shrink = lead ? 0.6 : scale * (0.2 + Math.random() * 0.4);
      const duration = lead ? DOT_MS : DOT_MS * (0.7 + Math.random());
      const delay = lead ? 0 : Math.random() * 70;
      const to = wellR + reach;
      dot.animate(
        [
          { transform: `translate(${cx * wellR}px, ${cy * wellR}px) scale(${scale})` },
          { transform: `translate(${cx * to - cy * drift}px, ${cy * to + cx * drift}px) scale(${shrink})` },
        ],
        { duration, delay, easing: EASE_OUT, fill: "none" }
      );
      dot.animate(
        [
          { opacity: 1, offset: 0 },
          { opacity: 1, offset: 0.55 },
          { opacity: 0, offset: 1 },
        ],
        { duration, delay, easing: "linear", fill: "none" }
      );
    });
  };

  const aimIcon = (ux: number, uy: number, dist: number) => {
    const icon = iconRef.current;
    if (!icon) return;
    const angle = (Math.atan2(-uy, -ux) * 180) / Math.PI + 90;
    icon.style.transition = "none";
    icon.style.transform = `rotate(${angle * clamp(dist / 12, 0, 1)}deg)`;
  };

  function relaxIcon() {
    const icon = iconRef.current;
    if (!icon) return;
    icon.style.transition = reduce.current ? "none" : "transform 360ms cubic-bezier(0.23, 1, 0.32, 1)";
    icon.style.transform = "rotate(0deg)";
  }

  const paint = () => {
    paintQueued.current = false;
    const band = bandRef.current;
    const hot = hotRef.current;
    const arc = arcRef.current;
    const fx = fxRef.current;
    if (!band || !hot || !arc || !fx) return;
    const { x, y } = pos.current;
    const { ux, uy } = dir.current;
    const proj = x * ux + y * uy;
    const p = clamp(proj / ARM, 0, 1);
    const dist = Math.hypot(x, y);
    let d = "";
    if (dist > 0.5) {
      const a = Math.atan2(y, x);
      const b = Math.acos(clamp((wellR - padR) / dist, -1, 1));
      d = [a + b, a - b]
        .map((t) => {
          const cx = Math.cos(t);
          const cy = Math.sin(t);
          return `M${(wellR * cx).toFixed(2)},${(wellR * cy).toFixed(2)}L${(x + padR * cx).toFixed(2)},${
            (y + padR * cy).toFixed(2)
          }`;
        })
        .join("");
    }
    band.setAttribute("d", d);
    hot.setAttribute("d", d);
    hot.style.opacity = String(p);
    fx.style.opacity = String(clamp(proj / 6, 0, 1));
    arc.setAttribute("stroke-dasharray", `${p} ${1 - p}`);
    arc.setAttribute("stroke-dashoffset", String(p / 2));
    arc.style.opacity = p > 0.01 ? "1" : "0";
    if (grip.current) aimIcon(ux, uy, dist);
    arc.setAttribute("transform", `rotate(${(Math.atan2(-uy, -ux) * 180) / Math.PI})`);
    if (dotPending.current && proj <= size / 4) launchDot();
  };

  const schedulePaint = () => {
    if (paintQueued.current) return;
    paintQueued.current = true;
    requestAnimationFrame(paint);
  };

  const setPosition = (x: number, y: number) => {
    pos.current.x = x;
    pos.current.y = y;
    applyTransform();
  };

  useEffect(() => {
    cancelSpring();
    setPosition(0, 0);
    paint();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, strokeWidth, armAt, maxPull, axis]);

  const settle = (v0: { x: number; y: number }) => {
    if (reduce.current) {
      const fx = fxRef.current;
      if (fx) {
        fx.style.transition = "opacity 200ms ease";
        fx.style.opacity = "0";
      }
      setTimeout(() => {
        setPosition(0, 0);
        paint();
        if (fx) fx.style.transition = "";
      }, 200);
      return;
    }
    cancelSpring();
    let x = pos.current.x;
    let y = pos.current.y;
    let vx = v0.x;
    let vy = v0.y;
    const stiffness = 520;
    const damping = 2 * Math.sqrt(stiffness) * (0.92 - clamp(recoil, 0, 1) * 0.4);
    const substep = 1 / 240;
    let lastTime = performance.now();
    const step = (now: number) => {
      springRaf.current = 0;
      let remaining = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      while (remaining > 0) {
        const dt = Math.min(substep, remaining);
        remaining -= dt;
        vx += (-stiffness * x - damping * vx) * dt;
        vy += (-stiffness * y - damping * vy) * dt;
        x += vx * dt;
        y += vy * dt;
      }
      setPosition(x, y);
      paint();
      if (Math.hypot(x, y) < 0.08 && Math.hypot(vx, vy) < 4) {
        setPosition(0, 0);
        paint();
        return;
      }
      springRaf.current = requestAnimationFrame(step);
    };
    springRaf.current = requestAnimationFrame(step);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || grip.current || e.button !== 0) return;
    const el = rootRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const scale = rect.width / (el.offsetWidth || rect.width) || 1;
    cancelSpring();
    const { x, y } = pos.current;
    const dNow = Math.hypot(x, y);
    const dClamped = Math.min(dNow, 0.95 * R);
    const rawNow = dNow > 0.5 ? (R * dClamped) / (R - dClamped) : 0;
    grip.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      scale,
      moved: false,
      hist: [],
      rawOrigin: dNow > 0.5 ? { x: (rawNow * x) / dNow, y: (rawNow * y) / dNow } : { x: 0, y: 0 },
      slop: e.pointerType === "touch" ? SLOP.coarse : SLOP.fine,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (error) {
      console.warn("SlingButton: pointer capture unavailable.", error);
    }
    setHeld(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = (e.clientX - g.startX) / g.scale;
    const dy = (e.clientY - g.startY) / g.scale;
    let rx = g.rawOrigin.x + dx;
    let ry = g.rawOrigin.y + dy;
    if (axis === "horizontal") ry = rubberband(ry, size / 4);
    else if (axis === "vertical") rx = rubberband(rx, size / 4);
    if (!g.moved && Math.hypot(dx, dy) > g.slop) g.moved = true;
    const raw = Math.hypot(rx, ry);
    if (raw < 0.01) return;
    const d = (R * raw) / (R + raw);
    const ux = rx / raw;
    const uy = ry / raw;
    dir.current = { ux, uy };
    setPosition(d * ux, d * uy);
    schedulePaint();
    const t = performance.now();
    g.hist.push({ x: d * ux, y: d * uy, t });
    while (g.hist.length > 4 || t - g.hist[0].t > 80) g.hist.shift();
    const isArmed = d >= ARM;
    if (isArmed !== armedRef.current) {
      armedRef.current = isArmed;
      setArmed(isArmed);
    }
  };

  const release = (pointerId: number, cancelled: boolean) => {
    const g = grip.current;
    if (!g || g.id !== pointerId) return;
    grip.current = null;
    skipClick.current = true;
    try {
      padRef.current?.releasePointerCapture(pointerId);
    } catch (error) {
      console.warn("SlingButton: pointer release unavailable.", error);
    }
    const d = Math.hypot(pos.current.x, pos.current.y);
    const p = d / ARM;
    const { ux, uy } = dir.current;
    let vx = 0;
    let vy = 0;
    if (!cancelled && g.hist.length > 1) {
      const a = g.hist[0];
      const b = g.hist[g.hist.length - 1];
      const dt = b.t - a.t;
      if (dt > 0 && performance.now() - b.t < 50) {
        vx = ((b.x - a.x) / dt) * 1000;
        vy = ((b.y - a.y) / dt) * 1000;
      }
    }
    const fm = Math.hypot(vx, vy);
    if (fm > FINGER_MAX) {
      vx *= FINGER_MAX / fm;
      vy *= FINGER_MAX / fm;
    }
    if (!g.moved) {
      relaxIcon();
      if (tapSends && !cancelled) onSend?.();
    } else {
      const fire = armedRef.current && !cancelled;
      const launch = fire ? launchSpeed * Math.min(p, POWER_CAP) : CANCEL * launchSpeed * Math.min(p, 1);
      let v0x = vx - ux * launch;
      let v0y = vy - uy * launch;
      const m = Math.hypot(v0x, v0y);
      if (m > HAND_MAX) {
        v0x *= HAND_MAX / m;
        v0y *= HAND_MAX / m;
      }
      if (!fire) relaxIcon();
      if (fire) {
        onSend?.();
        if (reduce.current) {
          setSent(true);
          setTimeout(() => setSent(false), 200);
        } else {
          power.current = clamp((Math.min(p, POWER_CAP) - 1) / (POWER_CAP - 1), 0, 1);
          dotPending.current = true;
          dotTimer.current = setTimeout(launchDot, 150);
        }
      }
      settle({ x: v0x, y: v0y });
    }
    armedRef.current = false;
    setHeld(false);
    setArmed(false);
  };

  useEffect(
    () => () => {
      cancelAnimationFrame(springRaf.current);
      clearTimeout(dotTimer.current);
    },
    []
  );

  return (
    <span
      ref={rootRef}
      className={`sling-button${className ? ` ${className}` : ""}`}
      data-armed={armed ? "" : undefined}
      data-sent={sent ? "" : undefined}
      style={
        {
          "--sl-size": `${size}px`,
          "--sl-svg": `${2 * H}px`,
          "--sl-pad": padColor,
          "--sl-icon": iconColor,
          "--sl-accent": accentColor,
          "--sl-well": wellColor,
          "--sl-band": bandColor,
          "--sl-stroke": `${strokeWidth}px`,
          "--sl-dot": `${DOT}px`,
        } as CSSProperties
      }
    >
      <svg className="sling-button__fx" viewBox={`${-H} ${-H} ${2 * H} ${2 * H}`} aria-hidden="true">
        <g ref={fxRef} className="sling-button__tension" style={{ opacity: 0 }}>
          <path ref={bandRef} className="sling-button__band" />
          <path ref={hotRef} className="sling-button__band sling-button__band--hot" />
        </g>
        <circle className="sling-button__well" r={wellR} />
        <circle
          ref={arcRef}
          className="sling-button__arc"
          r={arcR}
          pathLength="1"
          strokeDasharray="0 1"
          style={{ opacity: 0 }}
        />
      </svg>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          ref={(el) => {
            dotRefs.current[i] = el;
          }}
          className="sling-button__dot"
          aria-hidden="true"
        />
      ))}
      <span ref={moveRef} className="sling-button__move" style={{ transform: "translate(0px, 0px)" }}>
        <button
          ref={padRef}
          type="button"
          className="sling-button__pad"
          aria-label={ariaLabel}
          aria-describedby={hintId}
          aria-disabled={disabled || undefined}
          data-held={held ? "" : undefined}
          data-armed={armed ? "" : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => release(e.pointerId, false)}
          onPointerCancel={(e) => release(e.pointerId, true)}
          onLostPointerCapture={(e) => release(e.pointerId, true)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && grip.current) release(grip.current.id, true);
          }}
          onClick={() => {
            if (skipClick.current) {
              skipClick.current = false;
              return;
            }
            if (!disabled) onSend?.();
          }}
        >
          <span className="sling-button__face">
            <span ref={iconRef} className="sling-button__icon">
              {children ?? <DefaultIcon size={Math.round(size * 0.4)} />}
            </span>
          </span>
        </button>
      </span>
      <span id={hintId} className="sling-button__sr">
        Press Enter to send, or drag away and release.
      </span>
    </span>
  );
};

export default SlingButton;
