/**
 * WakeSlider — adapted from React Bits (https://www.reactbits.dev/micro/wake-slider)
 * Copyright (c) 2026 David Haz — MIT + Commons Clause License Condition v1.0.
 * See THIRD_PARTY_NOTICES.md.
 *
 * Thumbless range slider drawn as thin bars. Drag speed raises a wake behind
 * the handle that flattens again at rest.
 *
 * Local modification: the upstream relies on `motion/react` (useSpring,
 * useVelocity, useReducedMotion, useMotionValueEvent). This is a
 * dependency-free rewrite that keeps the exact markup/CSS contract
 * (`wake-slider`, `.wake-slider__track/__bar/__handle`, `--ws-*` variables,
 * `data-on`, reduced-motion fallback) but drives the spring and wake with a
 * single requestAnimationFrame integrator.
 */
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import "./WakeSlider.css";

const SETTLE_CYCLES = 11;
const FULL_SPEED = 320;
const MIN_REACH = 1.5;
const FLAT = 0.002;

const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));
const smoothstep = (s: number) => s * s * (3 - 2 * s);
const toPct = (value: number, min: number, max: number) => (max > min ? ((value - min) / (max - min)) * 100 : 0);
const snap = (value: number, min: number, max: number, step: number) => {
  if (!(max > min)) return min;
  if (!(step > 0)) return clamp(value, min, max);
  const lastWhole = min + Math.floor(Number(((max - min) / step).toFixed(6))) * step;
  const grid = clamp(Math.round((value - min) / step) * step + min, min, lastWhole);
  return Number(lastWhole < max && Math.abs(value - max) <= Math.abs(value - grid) ? max : grid).toFixed(6) as unknown as number;
};

export interface WakeSliderProps {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  bars?: number;
  height?: number;
  restHeight?: number;
  gap?: number;
  fillColor?: string;
  trackColor?: string;
  crestColor?: string;
  sensitivity?: number;
  reach?: number;
  skew?: number;
  glide?: number;
  smoothing?: number;
  showValue?: boolean;
  formatValue?: (value: number) => string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Dependency-free WakeSlider.
 *
 * The animation loop is a minimal spring+velocity integrator:
 *  - `target` = desired percentage (0..100)
 *  - `head`   = a critically-damped spring eased toward target
 *  - `speed`  = first-difference of head, low-passed (stands in for
 *    `useVelocity` + the `useSpring(speed)` smoothing)
 *  - each frame computes the per-bar wake amplitude from `speed` and paints
 *    `scaleY` transforms directly (no React re-render).
 *
 * Reduced motion pins every bar to `--ws-rest` and follows `target` exactly.
 */
const WakeSlider: React.FC<WakeSliderProps> = ({
  value: valueProp,
  defaultValue = 50,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  bars = 32,
  height = 56,
  restHeight = 12,
  gap = 4,
  fillColor = "#f5f5f5",
  trackColor = "#27272a",
  crestColor = "",
  sensitivity = 1,
  reach = 6,
  skew = 0.6,
  glide = 0.3,
  smoothing = 100,
  showValue = false,
  formatValue,
  disabled = false,
  ariaLabel = "Value",
  className = "",
}) => {
  const [inner, setInner] = useState(defaultValue);
  const value = clamp(valueProp ?? inner, min, max);
  const pct = toPct(value, min, max);
  const rest = Math.min(restHeight, height - 1) / height;

  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);
  const barEls = useRef<(HTMLSpanElement | null)[]>([]);
  const crestEls = useRef<(HTMLSpanElement | null)[]>([]);
  const pointerId = useRef<number | null>(null);
  const pointerLatest = useRef(value);
  pointerLatest.current = value;

  // Control state for the rAF loop.
  const engine = useRef({
    target: pct,
    head: pct,
    headVel: 0,
    speed: 0,
    lastHead: pct,
    lastTime: 0,
    running: false,
    raf: 0,
  });

  // Settings snapshot so the loop never depends on stale props.
  const settingsRef = useRef({ min, max, step, bars, height, rest, sensitivity, reach, skew, glide, smoothing });
  settingsRef.current = { min, max, step, bars, height, rest, sensitivity, reach, skew, glide, smoothing };
  const reduceRef = useRef(
    typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
  );

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return undefined;
    const onChange = () => {
      reduceRef.current = mq.matches;
    };
    onChange();
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
      if (engine.current.raf) {
        cancelAnimationFrame(engine.current.raf);
        engine.current.raf = 0;
        engine.current.running = false;
      }
    };
  }, []);

  const paint = useCallback(
    (force = false) => {
      const s = settingsRef.current;
      const reduce = reduceRef.current;
      const e = engine.current;
      const barsCount = s.bars;
      const h = ((reduce ? e.target : e.head) / 100) * (barsCount - 1);
      const v = reduce ? 0 : e.speed;
      const amp = smoothstep(clamp((Math.abs(v) * s.sensitivity) / FULL_SPEED, 0, 1));
      const direction = Math.sign(v) || 1;
      const r = MIN_REACH + (s.reach - MIN_REACH) * amp;
      const behind = r * (1 + s.skew);
      const ahead = r * (1 - 0.5 * s.skew);
      const lit = Math.round(h);
      const flat = !force && amp < FLAT && e.speed < FLAT;
      const liftBase = 1 - s.rest;

      for (let i = 0; i < barsCount; i++) {
        const bar = barEls.current[i];
        if (!bar) continue;
        const on = i <= lit ? "true" : "false";
        if (bar.dataset.on !== on) bar.dataset.on = on;
        if (flat) continue;
        const d = i - h;
        const R = d * direction < 0 ? behind : ahead;
        const lift = Math.abs(d) < R ? amp * Math.cos((Math.PI * d) / (2 * R)) ** 2 : 0;
        bar.style.transform = `scaleY(${(s.rest + lift * liftBase).toFixed(4)})`;
        const crest = crestEls.current[i];
        if (crest) crest.style.opacity = lift.toFixed(3);
      }
    },
    []
  );

  // One rAF loop owns both spring integration and painting.
  const runLoop = useCallback(
    (now: number) => {
      const e = engine.current;
      const s = settingsRef.current;
      const reduce = reduceRef.current;
      const dt = e.lastTime ? Math.min(0.05, Math.max(0.001, (now - e.lastTime) / 1000)) : 1 / 60;
      e.lastTime = now;

      if (!reduce) {
        // Critically damped spring toward target (units: percentage).
        // Explicit Euler on this spring blows up once w0 * dt approaches 2, and
        // a slow frame (dt clamped to 50ms, w0 up to 220) gets there easily — the
        // head then diverges and `lit` slams between both extremes. Sub-step so
        // each integration step stays well inside the stable range whatever the
        // real frame time is.
        const w0 = SETTLE_CYCLES / Math.max(s.glide, 0.05);
        const steps = Math.max(1, Math.ceil((w0 * dt) / 0.35));
        const h = dt / steps;
        for (let i = 0; i < steps; i++) {
          const acc = w0 * w0 * (e.target - e.head) - 2 * w0 * e.headVel;
          e.headVel += acc * h;
          e.head += e.headVel * h;
        }
        // Velocity: first difference, smoothed toward the raw speed.
        const rawSpeed = (e.head - e.lastHead) / dt * 1000;
        e.lastHead = e.head;
        const tau = Math.max(s.smoothing, 1) / 1000;
        const k = 1 - Math.exp(-dt / tau);
        e.speed += (rawSpeed - e.speed) * k;
      } else {
        e.head = e.target;
        e.headVel = 0;
        e.speed = 0;
      }

      paint(false);

      const settled =
        Math.abs(e.target - e.head) < 0.02 &&
        Math.abs(e.headVel) < 1 &&
        Math.abs(e.speed) < 0.5;
      if (settled) {
        e.running = false;
        e.raf = 0;
        return;
      }
      e.raf = requestAnimationFrame(runLoop);
    },
    [paint]
  );

  const wake = useCallback(() => {
    const e = engine.current;
    if (e.running) return;
    e.running = true;
    e.lastTime = performance.now();
    e.lastHead = e.head;
    if (!e.raf) e.raf = requestAnimationFrame(runLoop);
  }, [runLoop]);

  useLayoutEffect(() => {
    paint(true);
  }, [paint, pct]);

  useEffect(() => {
    if (pct !== engine.current.target) {
      engine.current.target = pct;
      wake();
    }
  }, [pct, wake]);

  const commit = useCallback(
    (next: number) => {
      const s = settingsRef.current;
      const clean = snap(next, s.min, s.max, s.step);
      if (clean === pointerLatest.current) return;
      pointerLatest.current = clean;
      if (valueProp === undefined) setInner(clean);
      onChange?.(clean);
    },
    [onChange, valueProp]
  );

  const commitFromX = useCallback(
    (x: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      if (!rect.width) return;
      let ratio = clamp((x - rect.left) / rect.width, 0, 1);
      if (getComputedStyle(track).direction === "rtl") ratio = 1 - ratio;
      const s = settingsRef.current;
      commit(s.min + ratio * (s.max - s.min));
    },
    [commit]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || pointerId.current !== null) return;
    pointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    rootRef.current?.removeAttribute("data-instant");
    handleRef.current?.focus({ preventScroll: true });
    commitFromX(e.clientX);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId === pointerId.current) commitFromX(e.clientX);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointerId.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    pointerId.current = null;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const s = settingsRef.current;
    const jumps: Record<string, number> = {
      ArrowRight: value + s.step,
      ArrowUp: value + s.step,
      ArrowLeft: value - s.step,
      ArrowDown: value - s.step,
      PageUp: value + s.step * 10,
      PageDown: value - s.step * 10,
      Home: s.min,
      End: s.max,
    };
    if (!(e.key in jumps)) return;
    e.preventDefault();
    const clean = snap(jumps[e.key], s.min, s.max, s.step);
    rootRef.current?.setAttribute("data-instant", "true");
    engine.current.head = toPct(clean, s.min, s.max);
    engine.current.headVel = 0;
    engine.current.speed = 0;
    engine.current.lastHead = engine.current.head;
    commit(clean);
  };

  const barNodes = useMemo(() => {
    barEls.current.length = bars;
    crestEls.current.length = bars;
    return Array.from({ length: bars }, (_, i) => (
      <span
        key={i}
        ref={(el) => {
          barEls.current[i] = el;
        }}
        className="wake-slider__bar"
      >
        {crestColor ? (
          <span
            ref={(el) => {
              crestEls.current[i] = el;
            }}
            className="wake-slider__crest"
          />
        ) : null}
      </span>
    ));
  }, [bars, crestColor]);

  const format = formatValue ?? String;

  return (
    <div
      ref={rootRef}
      className={`wake-slider${className ? ` ${className}` : ""}`}
      aria-disabled={disabled || undefined}
      style={
        {
          "--ws-fill": fillColor,
          "--ws-track": trackColor,
          "--ws-crest": crestColor || fillColor,
          "--ws-height": `${height}px`,
          "--ws-gap": `${gap}px`,
          "--ws-rest": rest,
        } as CSSProperties
      }
    >
      <div
        ref={trackRef}
        className="wake-slider__track"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        {barNodes}
        <button
          ref={handleRef}
          type="button"
          role="slider"
          className="wake-slider__handle"
          tabIndex={disabled ? -1 : 0}
          aria-label={ariaLabel}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={format(value)}
          aria-disabled={disabled || undefined}
          onKeyDown={onKeyDown}
        />
      </div>
      {showValue ? (
        <span className="wake-slider__value" aria-hidden="true">
          {format(value)}
        </span>
      ) : null}
    </div>
  );
};

export default WakeSlider;