/**
 * MorphSlider — lightweight WebGL2 fluid-displacement image slider inspired by
 * React Bits Morph Slider (https://www.reactbits.dev/components/morph-slider).
 *
 * Full-bleed edge-to-edge stage on mobile with fluid melt/displacement
 * transitions between slides, touch swipe support, bottom prev/next controls
 * inside the info panel, and zero rAF overhead while stationary. Falls back
 * gracefully to CSS crossfade when WebGL2 is unavailable or reduced motion is
 * requested.
 */
import React, { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import StarBorder from "../StarBorder/StarBorder";
import "./MorphSlider.css";

export interface MorphSliderItem {
  id: string;
  src: string;
  alt?: string;
  title: string;
  subtitle?: string;
  url?: string;
}

export interface MorphSliderProps {
  items: MorphSliderItem[];
  visitLabel?: string;
  onOpen?: (item: MorphSliderItem) => void;
  /** Optional background divider rendered between the full-bleed stage and info panel. */
  dividerSlot?: ReactNode;
  className?: string;
}

interface TextureSlot {
  tex: WebGLTexture;
  width: number;
  height: number;
  loaded: boolean;
}

const VERTEX = `#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D tFrom;
uniform sampler2D tTo;
uniform vec2 uResolution;
uniform vec2 uFromSize;
uniform vec2 uToSize;
uniform float uProgress;
uniform float uDir;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec2 coverUv(vec2 uv, vec2 viewSize, vec2 texSize) {
  float viewAspect = viewSize.x / max(viewSize.y, 1.0);
  float texAspect = texSize.x / max(texSize.y, 1.0);
  vec2 scale = texAspect > viewAspect
    ? vec2(viewAspect / texAspect, 1.0)
    : vec2(1.0, texAspect / viewAspect);
  return (uv - 0.5) * scale + 0.5;
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x / uResolution.x, 1.0 - gl_FragCoord.y / uResolution.y);
  float p = clamp(uProgress, 0.0, 1.0);
  float wave = sin(p * 3.14159265);

  // Flowing multi-octave fluid displacement field during transition
  float n1 = noise(uv * vec2(3.6, 2.8) + vec2(uDir * p * 1.4, p * 0.6));
  float n2 = noise(uv * vec2(7.5, 6.0) - vec2(uDir * p * 2.1, -p * 0.9));
  float field = (n1 * 0.65 + n2 * 0.35) * 2.0 - 1.0;

  vec2 drift = vec2(uDir * 0.14 + field * 0.055, field * 0.045);
  vec2 fromUv = uv + drift * p * wave;
  vec2 toUv = uv - drift * (1.0 - p) * wave;

  // Subtle breathing zoom during morph
  fromUv = (fromUv - 0.5) * (1.0 - 0.05 * wave) + 0.5;
  toUv = (toUv - 0.5) * (1.0 + 0.05 * wave) + 0.5;

  vec2 uvA = clamp(coverUv(fromUv, uResolution, uFromSize), 0.0, 1.0);
  vec2 uvB = clamp(coverUv(toUv, uResolution, uToSize), 0.0, 1.0);

  // Subtle chromatic split along the liquid melt front
  vec2 split = vec2(uDir * 0.008 * wave, 0.0);
  vec3 colA = vec3(
    texture(tFrom, clamp(uvA + split, 0.0, 1.0)).r,
    texture(tFrom, uvA).g,
    texture(tFrom, clamp(uvA - split, 0.0, 1.0)).b
  );
  vec3 colB = vec3(
    texture(tTo, clamp(uvB + split, 0.0, 1.0)).r,
    texture(tTo, uvB).g,
    texture(tTo, clamp(uvB - split, 0.0, 1.0)).b
  );

  // Directional wavy melt threshold across x
  float sweep = mix(uv.x, 1.0 - uv.x, step(0.0, -uDir));
  float edge = sweep * 0.45 + (n1 - 0.5) * 0.25;
  float blend = smoothstep(edge - 0.18, edge + 0.55, p * 1.38 - 0.08);
  blend = mix(blend, p, 0.35);

  vec3 color = mix(colA, colB, clamp(blend, 0.0, 1.0));

  // Subtle top/bottom feather so the full-bleed stage blends smoothly into obsidian
  float vFade = smoothstep(0.0, 0.03, uv.y) * smoothstep(1.0, 0.94, uv.y);
  fragColor = vec4(color * vFade, vFade);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function linkProgram(gl: WebGL2RenderingContext) {
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = vs && fs ? gl.createProgram() : null;
  if (!vs || !fs || !program) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  const names = ["tFrom", "tTo", "uResolution", "uFromSize", "uToSize", "uProgress", "uDir"];
  for (const name of names) uniforms[name] = gl.getUniformLocation(program, name);
  return { program, uniforms };
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const MorphDigits: React.FC<{ value: number }> = ({ value }) => (
  <span className="flex-carousel__digits">
    {String(value)
      .padStart(2, "0")
      .split("")
      .map((digit, index) => (
        <span key={index} className="flex-carousel__digit">
          <span className="flex-carousel__reel" style={{ transform: `translateY(${-Number(digit) * 10}%)` }}>
            {"0123456789".split("").map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
  </span>
);

export const MorphSlider: React.FC<MorphSliderProps> = ({
  items,
  visitLabel = "Visit Project",
  onOpen,
  dividerSlot,
  className = "",
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  const [fallback, setFallback] = useState(false);

  const transitionRef = useRef<{
    from: number;
    to: number;
    dir: number;
    start: number;
    duration: number;
    running: boolean;
  }>({
    from: 0,
    to: 0,
    dir: 1,
    start: 0,
    duration: 620,
    running: false,
  });

  const wakeRef = useRef<(() => void) | null>(null);
  const ensureTexRef = useRef<((index: number) => void) | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const goTo = useCallback(
    (nextIndex: number, explicitDir?: number) => {
      const n = itemsRef.current.length;
      if (n <= 1) return;
      const target = ((nextIndex % n) + n) % n;
      const cur = transitionRef.current.to;
      if (target === cur) return;
      const dir = explicitDir ?? (target > cur ? 1 : -1);
      transitionRef.current = {
        from: cur,
        to: target,
        dir,
        start: performance.now(),
        duration: 620,
        running: true,
      };
      setActive(target);
      ensureTexRef.current?.(target);
      ensureTexRef.current?.((target + 1) % n);
      ensureTexRef.current?.((target - 1 + n) % n);
      wakeRef.current?.();
    },
    []
  );

  const step = useCallback(
    (delta: number) => {
      goTo(transitionRef.current.to + delta, delta >= 0 ? 1 : -1);
    },
    [goTo]
  );

  const itemsKey = items.map((it) => it.src).join("|");

  useEffect(() => {
    const container = stageRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || !items.length) return undefined;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) {
      setFallback(true);
      return undefined;
    }

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "default",
    });
    const linked = gl ? linkProgram(gl) : null;
    if (!gl || !linked) {
      setFallback(true);
      return undefined;
    }
    setFallback(false);

    const vao = gl.createVertexArray();
    const textures = new Map<number, TextureSlot>();
    const images: HTMLImageElement[] = [];
    let alive = true;
    let raf = 0;
    let visible = false;
    let pageVisible = !document.hidden;
    let width = 1;
    let height = 1;

    const createPlaceholderTexture = (): TextureSlot => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([16, 16, 20, 255]));
      return { tex, width: 1200, height: 900, loaded: false };
    };

    const ensureTexture = (index: number): TextureSlot => {
      const n = itemsRef.current.length;
      const idx = ((index % n) + n) % n;
      const existing = textures.get(idx);
      if (existing) return existing;

      const slot = createPlaceholderTexture();
      textures.set(idx, slot);
      const item = itemsRef.current[idx];
      if (!item) return slot;

      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (!alive || gl.isContextLost()) return;
        gl.bindTexture(gl.TEXTURE_2D, slot.tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        slot.width = img.naturalWidth || 1200;
        slot.height = img.naturalHeight || 900;
        slot.loaded = true;
        wake();
      };
      img.src = item.src;
      images.push(img);
      return slot;
    };
    ensureTexRef.current = ensureTexture;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      // Cap DPR at 1.5 on mobile for crisp screenshots without excessive fillrate cost.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const pw = Math.max(2, Math.round(width * dpr));
      const ph = Math.max(2, Math.round(height * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      wake();
    };

    const draw = (now: number) => {
      raf = 0;
      if (!alive || !visible || !pageVisible || gl.isContextLost()) return;

      const tr = transitionRef.current;
      let rawT = 1;
      if (tr.running) {
        rawT = Math.min(1, Math.max(0, (now - tr.start) / tr.duration));
        if (rawT >= 1) tr.running = false;
      }
      const p = tr.running ? easeInOutCubic(rawT) : 1;

      const fromSlot = ensureTexture(tr.from);
      const toSlot = ensureTexture(tr.to);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(linked.program);
      gl.bindVertexArray(vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fromSlot.tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, toSlot.tex);

      const u = linked.uniforms;
      gl.uniform1i(u.tFrom, 0);
      gl.uniform1i(u.tTo, 1);
      gl.uniform2f(u.uResolution, canvas.width, canvas.height);
      gl.uniform2f(u.uFromSize, fromSlot.width, fromSlot.height);
      gl.uniform2f(u.uToSize, toSlot.width, toSlot.height);
      gl.uniform1f(u.uProgress, p);
      gl.uniform1f(u.uDir, tr.dir);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (tr.running) raf = requestAnimationFrame(draw);
    };

    const wake = () => {
      if (!raf && alive && visible && pageVisible) raf = requestAnimationFrame(draw);
    };
    wakeRef.current = wake;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) wake();
    });
    io.observe(container);

    const onVisibility = () => {
      pageVisible = !document.hidden;
      if (!pageVisible && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (pageVisible && visible) {
        wake();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Preload initial slide and immediate neighbours
    ensureTexture(0);
    if (items.length > 1) {
      ensureTexture(1);
      ensureTexture(items.length - 1);
    }
    resize();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      ensureTexRef.current = null;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      images.forEach((img) => {
        img.onload = null;
      });
      if (!gl.isContextLost()) {
        textures.forEach((slot) => gl.deleteTexture(slot.tex));
        gl.deleteVertexArray(vao);
        gl.deleteProgram(linked.program);
      }
    };
  }, [itemsKey]);

  // Horizontal swipe gestures on the full-bleed stage (vertical page scroll untouched)
  const swipeRef = useRef<{ active: boolean; x: number; y: number; locked: "h" | "v" | "" }>({
    active: false,
    x: 0,
    y: 0,
    locked: "",
  });

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
    swipeRef.current = { active: true, x: e.clientX, y: e.clientY, locked: "" };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = swipeRef.current;
    if (!s.active) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.locked && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      s.locked = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = swipeRef.current;
    if (!s.active) return;
    s.active = false;
    if (s.locked !== "h") return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) >= 34) {
      step(dx < 0 ? 1 : -1);
    }
  };

  const current = items[active] || items[0];

  return (
    <div className={`morph-slider${className ? ` ${className}` : ""}`}>
      <div
        ref={stageRef}
        className="morph-slider__stage"
        role="region"
        aria-roledescription="carousel"
        aria-label="Selected works gallery"
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          swipeRef.current.active = false;
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            step(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            step(-1);
          }
        }}
      >
        {fallback && current ? (
          <img
            key={current.id}
            src={current.src}
            alt={current.alt || current.title}
            className="morph-slider__fallback-img"
            decoding="async"
          />
        ) : (
          <canvas ref={canvasRef} className="morph-slider__canvas" aria-hidden="true" />
        )}
      </div>

      {dividerSlot}

      {current && (
        <div className="morph-slider__info">
          <div className="morph-slider__controls-row">
            <button
              type="button"
              className="morph-slider__nav"
              onClick={() => step(-1)}
              aria-label="Previous work"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <div className="morph-slider__meta">
              <span className="flex-carousel__count">
                <MorphDigits value={active + 1} />
                <span className="flex-carousel__slash">/</span>
                <span>{String(items.length).padStart(2, "0")}</span>
              </span>
              <h3 key={current.id} className="morph-slider__heading">
                {current.title}
              </h3>
            </div>

            <button
              type="button"
              className="morph-slider__nav"
              onClick={() => step(1)}
              aria-label="Next work"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>

          {current.subtitle && (
            <p key={`${current.id}-sub`} className="morph-slider__desc">
              {current.subtitle}
            </p>
          )}

          {current.url && (
            <div className="morph-slider__actions">
              <StarBorder
                onClick={() => onOpen?.(current)}
                className="fc-visit-btn"
                color="#ffffff"
                sparkle
                clickPulse
                duration={4}
                trailLength={0.3}
                stars={1}
                glow={0.6}
                rounding={12}
              >
                <span>{visitLabel}</span>
                <svg width="14" height="14" strokeWidth="2.2" aria-hidden="true">
                  <use href="#icon-arrow-out" />
                </svg>
              </StarBorder>
            </div>
          )}

          <div className="morph-slider__dots" role="tablist" aria-label="Works selector">
            {items.map((it, idx) => (
              <button
                key={it.id}
                type="button"
                role="tab"
                aria-selected={idx === active}
                aria-label={it.title}
                className={`flex-carousel__dot${idx === active ? " is-active" : ""}`}
                onClick={() => goTo(idx)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MorphSlider;
