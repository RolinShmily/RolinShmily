import React, { useEffect, useRef, useState, type CSSProperties } from "react";
import StarBorder from "../StarBorder/StarBorder";

export interface FlexCarouselItem {
  id: string;
  src: string;
  alt?: string;
  title: string;
  subtitle?: string;
  url?: string;
}

export interface FlexCarouselProps {
  items: FlexCarouselItem[];
  cardHeight?: number;
  gap?: number;
  radius?: number;
  bend?: number;
  dispersion?: number;
  visitLabel?: string;
  /**
   * When provided, the carousel becomes scroll-driven: vertical page scroll
   * (0..1 returned by the getter) maps to the horizontal travel. Horizontal
   * pointer drags take over and report where they landed through
   * `onDragProgress`, so the page can move its scroll to match.
   */
  progressSource?: () => number;
  /**
   * Scroll-driven mode only. Fired while a horizontal drag is in progress and
   * once more with the settled landing point on release, both as 0..1 along the
   * same axis `progressSource` reports. The page is expected to seek its scroll
   * position to match — without that the gallery snaps back on release, because
   * the page still owns the authoritative progress.
   */
  onDragProgress?: (progress: number) => void;
  /**
   * Click the centered card to enlarge it in place (no frame, no modal), as in
   * the original React Bits component. Clicking the enlarged card again shrinks
   * it back; clicking anywhere else closes it. Opening the project is left to
   * the Visit button.
   */
  focusOnClick?: boolean;
  /** Fired when the centered card is selected (click, Enter or Space). */
  onSelect?: (index: number, item: FlexCarouselItem) => void;
  /** Fired when a project is explicitly opened (Visit action). */
  onOpen?: (item: FlexCarouselItem) => void;
  className?: string;
  style?: CSSProperties;
}

interface Slot {
  item: FlexCarouselItem;
  index: number;
  texture: WebGLTexture | null;
  aspect: number;
  loaded: boolean;
  failed: boolean;
  ready: number;
  color: [number, number, number];
  image: [number, number];
  dispose: () => void;
}

interface Metrics {
  cardH: number;
  widths: number[];
  centers: number[];
  gap: number;
  loop: number;
}

interface Instance {
  index: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

const TAPS = 14;
const PIXEL_BUDGET = 3.2e6;
/** Spring stiffness of the focus (enlarge) animation, as in the original. */
const FOCUS_STIFFNESS = 64;

const wrap = (value: number, size: number) => ((((value + size / 2) % size) + size) % size) - size / 2;
const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);
const easeInOut = (value: number) => {
  const t = clamp01(value);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

const CARD_VERTEX = `#version 300 es
in vec2 aPos;
uniform vec4 uRect;
uniform vec2 uResolution;
out vec2 vLocal;
void main() {
  vLocal = vec2(aPos.x, -aPos.y) * uRect.zw;
  vec2 px = uRect.xy + vLocal;
  gl_Position = vec4(px.x / uResolution.x * 2.0 - 1.0, 1.0 - px.y / uResolution.y * 2.0, 0.0, 1.0);
}`;

const CARD_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D tMap;
uniform vec2 uSize;
uniform vec2 uImage;
uniform float uRadius;
uniform float uAlpha;
uniform float uReady;
uniform float uShift;
uniform float uDpr;
uniform vec3 uPlaceholder;
in vec2 vLocal;
out vec4 fragColor;

float roundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  float sd = roundedBox(vLocal, uSize * 0.5, min(uRadius, min(uSize.x, uSize.y) * 0.5));
  float mask = clamp(0.5 - sd * uDpr, 0.0, 1.0);
  vec2 local = vLocal / uSize + 0.5;
  float cardAspect = uSize.x / uSize.y;
  float imageAspect = uImage.x / max(uImage.y, 1.0);
  vec2 scale = imageAspect > cardAspect ? vec2(cardAspect / imageAspect, 1.0) : vec2(1.0, imageAspect / cardAspect);
  scale /= 1.05;
  vec2 uv = vec2(local.x, local.y);
  uv = (uv - 0.5) * scale + 0.5;
  uv.x += uShift * (1.0 - scale.x) * 0.5;
  vec3 image = texture(tMap, uv).rgb;
  vec3 color = mix(uPlaceholder, image, uReady);

  // Subtle crisp 1px rim border inside card perimeter
  float rim = smoothstep(-1.6 / uDpr, -0.4 / uDpr, sd) * (1.0 - smoothstep(-0.2 / uDpr, 0.6 / uDpr, sd));
  color = mix(color, color + vec3(0.14), rim * 0.65);

  float alpha = mask * uAlpha;
  fragColor = vec4(color * alpha, alpha);
}`;

const LENS_VERTEX = `#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`;

const LENS_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D tScene;
uniform vec2 uResolution;
uniform float uDpr;
uniform vec2 uCenter;
uniform float uFlatHalf;
uniform float uFlow;
uniform float uDispersion;
uniform float uStrength;
uniform float uTime;
out vec4 fragColor;

void main() {
  vec2 frag = gl_FragCoord.xy / uDpr;
  vec2 uv = frag / uResolution;
  vec2 rel = frag - vec2(uCenter.x, uResolution.y - uCenter.y);

  // Keep the centered preview zone completely straight and still; only outside
  // that display zone do the left and right flanks smoothly S-curve
  // (top-left <-> bottom-right), gently contract, and float in a slow wave.
  float halfW = uResolution.x * 0.5;
  float flankSpan = max(halfW - uFlatHalf, 1.0);
  float t = clamp((abs(rel.x) - uFlatHalf) / flankSpan, 0.0, 1.0);
  float sCurve = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  float sSlope = 16.0 * t * t * (1.0 - t) * (1.0 - t);
  float side = sign(rel.x);

  // Slow left-to-right traveling wave gated by sCurve so the center stays
  // motionless while both flanks breathe organically around their S-curve.
  float ripple = sin(uTime * 1.15 - side * t * 2.1) * 0.72 + sin(uTime * 0.65 - side * t * 1.1 + 1.2) * 0.28;
  float floatWave = ripple * sCurve;

  float lift = (sCurve * side * uFlow + floatWave * abs(uFlow) * 0.28) * uStrength;
  float pinchY = (rel.y - lift) * sCurve * (0.11 + 0.025 * ripple) * uStrength;
  // Curved-glass outward stretch along the outer flanks (derivative stays < 1
  // so pixels elongate smoothly like thick lens edges without folding back).
  float stretchX = -side * sCurve * flankSpan * (0.2 + 0.025 * ripple) * uStrength;
  vec2 drift = vec2(stretchX, -lift + pinchY);
  vec2 shifted = uv + drift / uResolution;

  vec2 texels = uResolution * uDpr;
  vec2 gx = dFdx(shifted);
  vec2 gy = dFdy(shifted);
  gx *= min(1.0, 3.0 / max(length(gx * texels), 1e-4));
  gy *= min(1.0, 3.0 / max(length(gy * texels), 1e-4));

  vec4 color = textureGrad(tScene, shifted, gx, gy);

  // Prismatic chromatic stretch decoupled from bend magnitude, following the
  // outer glass stretch + S-curve refraction tangent (strictly 0 in center).
  float flowSign = uFlow < 0.0 ? -1.0 : 1.0;
  vec2 spreadDir = vec2(
    side * (0.85 * sCurve + 0.25 * sSlope),
    side * flowSign * (0.48 * sSlope + 0.22 * sCurve) + floatWave * 0.16
  );
  vec2 spread = spreadDir * (uDispersion * uStrength) / uResolution;
  float spreadPx = length(spread * texels);
  if (spreadPx > 0.35) {
    vec3 sumRgb = vec3(0.0);
    vec3 sumA = vec3(0.0);
    vec3 normW = vec3(0.0);
    for (int i = 0; i < ${TAPS}; i++) {
      float s = (float(i) + 0.5) / float(${TAPS});
      vec4 c = textureGrad(tScene, shifted + spread * (s - 0.5), gx, gy);
      vec3 w = max(1.0 - abs(vec3(s) - vec3(0.14, 0.5, 0.86)) * 2.5, 0.0);
      sumRgb += c.rgb * w;
      sumA += vec3(c.a) * w;
      normW += w;
    }
    vec3 dispRgb = sumRgb / max(normW, vec3(1e-4));
    vec3 aCh = sumA / max(normW, vec3(1e-4));
    float dispA = max(aCh.r, max(aCh.g, aCh.b));
    color = mix(color, vec4(dispRgb, dispA), smoothstep(0.35, 2.0, spreadPx));
  }

  // Soft edge fade at outer carousel sides so cards emerge gracefully along
  // the S-contracted flanks, plus a gentle top/bottom feather that tightens
  // during focus zoom so the enlarged preview card keeps crisp unclipped edges.
  float edgeFade = smoothstep(0.0, 0.1, uv.x) * smoothstep(1.0, 0.9, uv.x);
  float vEdge = mix(0.012, 0.04, uStrength);
  float verticalFade = smoothstep(0.0, vEdge, uv.y) * smoothstep(1.0, 1.0 - vEdge, uv.y);
  fragColor = color * (edgeFade * verticalFade);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function linkProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string) {
  const vs = compile(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = vs && fs ? gl.createProgram() : null;
  if (!vs || !fs || !prog) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(prog, i);
    if (info) uniforms[info.name] = gl.getUniformLocation(prog, info.name);
  }
  return { program: prog, uniforms };
}

const Digits: React.FC<{ value: number }> = ({ value }) => (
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

/**
 * FlexCarousel — Zero-dependency WebGL2 port of React Bits FlexCarousel.
 *
 * Two-pass optical lens-refraction carousel with infinite wrap, momentum drag,
 * horizontal swipe, keyboard arrows, prev/next buttons, and animated rolling odometer counter.
 */
export const FlexCarousel: React.FC<FlexCarouselProps> = ({
  items,
  cardHeight = 0.72,
  gap = 20,
  radius = 16,
  bend = 0.28,
  dispersion = 0.35,
  visitLabel = "Visit Project",
  progressSource,
  onDragProgress,
  focusOnClick = true,
  onSelect,
  onOpen,
  className = "",
  style,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const infoRef = useRef<HTMLDivElement | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const progressRef = useRef(progressSource);
  progressRef.current = progressSource;
  const onDragProgressRef = useRef(onDragProgress);
  onDragProgressRef.current = onDragProgress;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;
  const focusOnClickRef = useRef(focusOnClick);
  focusOnClickRef.current = focusOnClick;
  const scrollMode = Boolean(progressSource);
  const controlsRef = useRef<{ step: (d: number) => void; goTo: (i: number) => void } | null>(null);
  const [active, setActive] = useState(0);
  const [focusOpen, setFocusOpen] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);

  const itemsKey = items.map((x) => x.src).join("|");

  useEffect(() => {
    const container = stageRef.current;
    if (!container || !items.length) return;

    const canvas = document.createElement("canvas");
    canvas.className = "flex-carousel__canvas";
    canvas.setAttribute("aria-hidden", "true");
    container.prepend(canvas);

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });

    if (!gl) {
      setFallbackMode(true);
      canvas.remove();
      return;
    }

    const cardProg = linkProgram(gl, CARD_VERTEX, CARD_FRAGMENT);
    const lensProg = linkProgram(gl, LENS_VERTEX, LENS_FRAGMENT);
    if (!cardProg || !lensProg) {
      setFallbackMode(true);
      canvas.remove();
      return;
    }

    // Quad geometry for cards (-0.5..0.5)
    const cardVao = gl.createVertexArray();
    const cardBuf = gl.createBuffer();
    gl.bindVertexArray(cardVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, cardBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(cardProg.program, "aPos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    const lensVao = gl.createVertexArray();

    // Offscreen FBO target
    const fbo = gl.createFramebuffer();
    const fboTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 2, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const anisoExt = gl.getExtension("EXT_texture_filter_anisotropic");
    const maxAniso = anisoExt ? Math.min(8, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let slots: Slot[] = [];
    let width = 1;
    let height = 1;
    let infoIdleReserve = 0;
    let infoFocusReserve = 0;
    let dpr = 1;
    let fboW = 2;
    let fboH = 2;
    let pos = 0;
    let vel = 0;
    let goal = 0;
    /** When a manual drag ends, ignore the trailing click for a short window so
     * a drag that settles on the center card doesn't also run stage one. */
    let lastDragEnd = 0;
    /** True from the moment a scroll-mode drag starts until the page scroll it
     * asked for has landed. While set, the frame loop must not overwrite `goal`
     * from `progressTarget` — that read is still the pre-drag value until the
     * page has caught up, and letting it in would yank the gallery back. */
    let dragOwned = false;
    /** Deadline for `dragOwned`, so a page that cannot seek (no scroll travel,
     * reduced motion, a detached section) still hands control back. */
    let dragOwnedUntil = 0;
    let mode: "spring" | "wheel" = "spring";
    let wheelAt = 0;
    let raf = 0;
    let last = performance.now();
    let visible = true;
    let alive = true;
    let dirty = true;
    let fboReady = false;
    let waveTime = 0;
    let activeIndex = -1;
    let layout: Metrics | null = null;
    let resnap = true;
    let energy = 0;
    let lastPos = 0;
    let instances: Instance[] = [];
    let hover = "";
    let lift = 1;
    /** Focus (enlarge) state. `pending` is the index to enlarge once the
     * carousel has finished centering a non-active card that was clicked. */
    const focus = { index: -1, pending: -1, t: 0, v: 0, target: 0 };

    const pointer = {
      x: 0,
      y: 0,
      over: false,
      down: false,
      id: -1,
      startX: 0,
      startY: 0,
      startPos: 0,
      dragging: false,
      touch: false,
      samples: [] as { x: number; t: number }[],
    };

    const makeSlot = (item: FlexCarouselItem, index: number): Slot => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (anisoExt && maxAniso > 0) {
        gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
      }
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([22, 22, 26, 255])
      );

      const slot: Slot = {
        item,
        index,
        texture: tex,
        aspect: 4 / 3,
        loaded: false,
        failed: false,
        ready: 0,
        color: [0.1, 0.1, 0.12],
        image: [1200, 896],
        dispose: () => {},
      };

      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (!alive || !slots.includes(slot) || !tex) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        slot.image = [img.naturalWidth || 1200, img.naturalHeight || 896];
        slot.aspect = 4 / 3;
        slot.loaded = true;
        dirty = true;
        start();
      };
      img.onerror = () => {
        if (!alive) return;
        slot.failed = true;
        slot.ready = 1; // show the placeholder card (fade-in never drives it to 1)
        dirty = true;
        start();
      };
      img.src = item.src;

      slot.dispose = () => {
        img.onload = null;
        img.onerror = null;
        if (tex && !gl.isContextLost()) gl.deleteTexture(tex);
      };
      return slot;
    };

    const calcMetrics = (): Metrics => {
      const cardH = Math.max(120, Math.min(height * cardHeight, width * 0.74));
      const cardW = cardH * (4 / 3);
      const widths = slots.map(() => cardW);
      const centers: number[] = [];
      let cursor = 0;
      for (let i = 0; i < widths.length; i++) {
        centers.push(cursor + widths[i] / 2);
        cursor += widths[i] + gap;
      }
      return { cardH, widths, centers, gap, loop: Math.max(cursor, 1) };
    };

    const readProgress = (): number => {
      const fn = progressRef.current;
      if (!fn) return 0;
      const value = fn();
      return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
    };

    const progressTarget = (m: Metrics): number => {
      if (!scrollMode) return m.centers[0] ?? 0;
      const first = m.centers[0] ?? 0;
      const last = m.centers[m.centers.length - 1] ?? first;
      return first + readProgress() * (last - first);
    };

    /**
     * Wrap any position along the infinite loop onto the canonical single-pass
     * track `[first - halfStep, first - halfStep + m.loop)` so dragging past
     * the last card onto card 1 (or backwards from card 1 onto the last card)
     * maps cleanly to the wrapped card rather than clamping and rebounding.
     */
    const wrapToTrack = (m: Metrics, at: number): number => {
      const first = m.centers[0] ?? 0;
      const halfStep = ((m.widths[0] ?? 0) + m.gap) * 0.5;
      const origin = first - halfStep;
      return origin + ((((at - origin) % m.loop) + m.loop) % m.loop);
    };

    /**
     * Exact inverse of `progressTarget`, modulo `m.loop` across the wrap seam.
     */
    const progressFromPos = (m: Metrics, at: number): number => {
      const first = m.centers[0] ?? 0;
      const last = m.centers[m.centers.length - 1] ?? first;
      const span = last - first;
      const canonical = wrapToTrack(m, at);
      return span > 0 ? clamp01((canonical - first) / span) : 0;
    };

    /**
     * Shift `pos`, `goal`, `lastPos`, and `pointer.startPos` by an exact integer
     * multiple of `m.loop` so the wrapped position matches the canonical scroll
     * track without moving any rendered card by even a subpixel.
     */
    const rebaseLoop = (m: Metrics, reference: number): number => {
      const canonical = wrapToTrack(m, reference);
      const shift = reference - canonical;
      if (Math.abs(shift) > 0.5) {
        pos -= shift;
        goal -= shift;
        lastPos -= shift;
        pointer.startPos -= shift;
      }
      return canonical;
    };

    const nearest = (m: Metrics, at: number) => {
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i < m.centers.length; i++) {
        const d = Math.abs(wrap(m.centers[i] - at, m.loop));
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      return best;
    };

    const snapPoint = (m: Metrics, at: number) => {
      const i = nearest(m, at);
      return at + wrap(m.centers[i] - at, m.loop);
    };

    const stepBy = (delta: number) => {
      if (!slots.length) return;
      const m = calcMetrics();
      let at = snapPoint(m, goal);
      let idx = nearest(m, at);
      const n = m.centers.length;
      for (let k = 0; k < Math.abs(delta); k++) {
        const next = (idx + (delta > 0 ? 1 : n - 1)) % n;
        const dist =
          delta > 0
            ? m.widths[idx] / 2 + m.gap + m.widths[next] / 2
            : -(m.widths[next] / 2 + m.gap + m.widths[idx] / 2);
        at += dist;
        idx = next;
      }
      goal = at;
      mode = "spring";
      if (scrollMode) {
        const canonical = rebaseLoop(m, goal);
        goal = canonical;
        dragOwned = true;
        dragOwnedUntil = performance.now() + 400;
        onDragProgressRef.current?.(progressFromPos(m, canonical));
      }
      dirty = true;
      start();
    };

    const goToIndex = (index: number) => {
      if (!slots.length) return;
      const m = calcMetrics();
      const i = ((index % m.centers.length) + m.centers.length) % m.centers.length;
      goal = goal + wrap(m.centers[i] - goal, m.loop);
      mode = "spring";
      dirty = true;
      start();
    };

    const openFocus = (index: number) => {
      focus.index = index;
      focus.pending = -1;
      focus.target = 1;
      setFocusOpen(true);
      dirty = true;
      start();
    };

    /** Returns true when a focus was open and has now been closed. */
    const closeFocus = () => {
      focus.pending = -1;
      if (focus.target === 0) return false;
      focus.target = 0;
      setFocusOpen(false);
      dirty = true;
      start();
      return true;
    };

    controlsRef.current = { step: stepBy, goTo: goToIndex };

    let resizePending = true;
    const applyResize = () => {
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      const infoH = infoRef.current?.offsetHeight ?? 0;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const idleShift = Math.min(4.4 * rem, Math.max(2.6 * rem, window.innerHeight * 0.068));
      infoIdleReserve = infoH > 0 ? infoH + idleShift : height * 0.34;
      infoFocusReserve = infoH > 0 ? Math.max(0, infoH - 6) : height * 0.24;
      dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (width * height)));
      const pw = Math.max(2, Math.round(width * dpr));
      const ph = Math.max(2, Math.round(height * dpr));
      canvas.width = pw;
      canvas.height = ph;
      fboW = pw;
      fboH = ph;
      gl.bindTexture(gl.TEXTURE_2D, fboTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, fboW, fboH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      fboReady = false;
      dirty = true;
    };

    const frame = (now: number) => {
      raf = 0;
      if (!alive || gl.isContextLost()) return;
      if (resizePending) {
        resizePending = false;
        applyResize();
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!slots.length) return;

      const m = calcMetrics();
      const n = slots.length;
      let animating = false;

      if (resnap) {
        goal = progressTarget(m);
        pos = goal;
        vel = 0;
        resnap = false;
      } else if (layout && Math.abs(layout.loop - m.loop) > 0.5) {
        const curIdx = nearest(layout, pos);
        const offset = wrap(pos - layout.centers[curIdx], layout.loop);
        pos = m.centers[curIdx] + offset * (m.widths[curIdx] / Math.max(layout.widths[curIdx], 1));
        goal = m.centers[curIdx];
        animating = true;
      }
      layout = m;

      // Re-read the page progress every frame while scroll-driven. Scroll
      // events can be coalesced or dropped during big programmatic jumps;
      // sampling here guarantees the gallery converges on the true position.
      // A manual pointer drag takes over for as long as `dragOwned` holds —
      // including the frames after release, until the page scroll the drag
      // requested has actually landed.
      if (scrollMode && !pointer.dragging) {
        if (dragOwned) {
          const target = progressTarget(m);
          if (Math.abs(target - goal) < 0.5 || now > dragOwnedUntil) dragOwned = false;
        }
        if (!dragOwned) goal = progressTarget(m);
      }

      if (mode === "wheel" && now - wheelAt > 140) {
        goal = snapPoint(m, goal);
        mode = "spring";
      }

      if (!pointer.dragging) {
        if (scrollMode && reducedMotion) {
          // Reduced motion: follow the page position directly, no easing.
          if (pos !== goal) animating = true;
          pos = goal;
          vel = 0;
        } else {
          const stiffness = mode === "wheel" ? 75 : 54;
          const damping = 2 * Math.sqrt(stiffness);
          const substeps = Math.ceil(dt / (1 / 240));
          const h = dt / substeps;
          for (let i = 0; i < substeps; i++) {
            const acc = stiffness * (goal - pos) - damping * vel;
            vel += acc * h;
            pos += vel * h;
          }
          if (Math.abs(goal - pos) < 0.05 && Math.abs(vel) < 0.5) {
            pos = goal;
            vel = 0;
          } else {
            animating = true;
          }
        }
      } else {
        animating = true;
      }

      if (Math.abs(pos) > m.loop * 8) {
        const shift = Math.round(pos / m.loop) * m.loop;
        pos -= shift;
        goal -= shift;
        pointer.startPos -= shift;
      }

      const cur = nearest(m, pos);
      if (cur !== activeIndex) {
        activeIndex = cur;
        setActive(cur);
      }

      // A flanking card was clicked: enlarge it once it has settled in the
      // centre (original behaviour).
      if (focus.pending >= 0 && mode === "spring" && Math.abs(goal - pos) < 1.5 && Math.abs(vel) < 30) {
        if (cur === focus.pending) openFocus(cur);
        else focus.pending = -1;
      }

      const travel = Math.abs(pos - lastPos) / dt;
      lastPos = pos;
      const energyTarget = reducedMotion ? 0 : Math.min(travel / 2400, 1);
      energy += (energyTarget - energy) * (1 - Math.exp(-dt / (energyTarget > energy ? 0.07 : 0.32)));
      if (energy > 0.001) animating = true;

      for (let i = 0; i < n; i++) {
        if (slots[i].loaded && slots[i].ready < 1) {
          slots[i].ready = Math.min(1, slots[i].ready + dt / 0.35);
          animating = true;
        }
      }

      // Focus spring (critically damped), then the enlarged card's scale.
      focus.v += (FOCUS_STIFFNESS * (focus.target - focus.t) - 2 * Math.sqrt(FOCUS_STIFFNESS) * focus.v) * dt;
      focus.t += focus.v * dt;
      if (Math.abs(focus.target - focus.t) < 0.0005 && Math.abs(focus.v) < 0.001) {
        focus.t = focus.target;
        focus.v = 0;
      } else {
        animating = true;
      }
      const focusAmount = clamp01(focus.t);
      const focusEase = easeInOut(focusAmount);
      const availIdle = Math.max(m.cardH, height - infoIdleReserve);
      const availFocus = Math.max(m.cardH, height - infoFocusReserve);
      const focusW = focus.index >= 0 && focus.index < n ? m.widths[focus.index] : m.cardH;
      const focusTargetH = scrollMode ? Math.min(height * 0.72, Math.max(m.cardH, availFocus - 20)) : height * 0.84;
      const focusScale = Math.max(1, Math.min(1.5, focusTargetH / m.cardH, (width * 0.88) / focusW));
      const nextLift = 1 + (focusScale - 1) * focusEase;
      if (Math.abs(nextLift - lift) > 0.0005) {
        lift = nextLift;
        container.style.setProperty("--flex-carousel-lift", lift.toFixed(4));
      }

      const ambientFloat = !reducedMotion && Math.abs(bend) > 1e-4 && focusEase < 0.999;
      if (ambientFloat) waveTime += dt;

      const sceneDirty = dirty || animating || pointer.dragging || !fboReady;
      const idleSlack = Math.max(0, availIdle - m.cardH);
      const idleGapBelow = Math.min(idleSlack * 0.38, 84);
      const idleY = scrollMode ? availIdle - idleGapBelow - m.cardH * 0.5 : height / 2;
      const focusCenterY = scrollMode ? availFocus * 0.5 : height / 2;
      const homeY = idleY + (focusCenterY - idleY) * focusEase;

      if (sceneDirty) {
        dirty = false;
        instances = [];

        // Pass 1: draw cards into offscreen FBO (skipped when only ambient flank wave updates)
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, fboW, fboH);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(cardProg.program);
        gl.bindVertexArray(cardVao);

        const cu = cardProg.uniforms;
        gl.uniform2f(cu.uResolution, width, height);
        gl.uniform1f(cu.uDpr, dpr);
        gl.uniform1f(cu.uRadius, radius);
        gl.uniform1i(cu.tMap, 0);

        const shrink = 1 - 0.14 * energy;
        const homeX = width / 2;

        const draws: { i: number; rel: number; x: number; cw: number; ch: number; alpha: number }[] = [];
        for (let i = 0; i < n; i++) {
          const w = m.widths[i];
          const baseRel = wrap(m.centers[i] - pos, m.loop);
          for (let k = -2; k <= 2; k++) {
            const rel = baseRel + k * m.loop;
            if (Math.abs(rel) - w / 2 > width + 60) continue;
            let x = homeX + rel;
            let scale = shrink;
            let alpha = 1;
            if (focusAmount > 0) {
              if (i === focus.index && Math.abs(rel) < w) {
                scale *= 1 + (focusScale - 1) * focusEase;
              } else {
                // Neighbours part sideways and fade out, further ones first.
                const order = Math.min(Math.abs(rel) / width, 1) * 0.25;
                const part = easeInOut(focusAmount * 1.25 - order);
                x += Math.sign(rel) * part * width * 0.7;
                alpha *= 1 - part;
              }
            }
            const cw = w * scale;
            const ch = m.cardH * scale;
            if (alpha <= 0.001) continue;
            if (x + cw / 2 < -60 || x - cw / 2 > width + 60) continue;
            draws.push({ i, rel, x, cw, ch, alpha });
          }
        }
        draws.sort((a, b) => Math.abs(b.rel) - Math.abs(a.rel));

        for (const draw of draws) {
          const slot = slots[draw.i];
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, slot.texture);
          gl.uniform4f(cu.uRect, draw.x, homeY, draw.cw + 2, draw.ch + 2);
          gl.uniform2f(cu.uSize, draw.cw, draw.ch);
          gl.uniform2f(cu.uImage, slot.image[0], slot.image[1]);
          gl.uniform1f(cu.uAlpha, (reducedMotion ? 1 : slot.ready) * draw.alpha);
          gl.uniform1f(cu.uReady, slot.ready);
          gl.uniform1f(cu.uShift, reducedMotion ? 0 : Math.max(-1, Math.min(1, draw.rel / (width * 0.75))));
          gl.uniform3f(cu.uPlaceholder, slot.color[0], slot.color[1], slot.color[2]);
          gl.drawArrays(gl.TRIANGLES, 0, 6);

          instances.push({
            index: draw.i,
            x0: draw.x - draw.cw / 2,
            x1: draw.x + draw.cw / 2,
            y0: homeY - draw.ch / 2,
            y1: homeY + draw.ch / 2,
          });
        }

        // Generate mipmaps on FBO texture for crisp lens refraction
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, fboTex);
        gl.generateMipmap(gl.TEXTURE_2D);
        fboReady = true;
      }

      if (sceneDirty || ambientFloat) {
        // Pass 2: draw optical S-curve lens refraction & ambient flank float to screen
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.BLEND);
        gl.useProgram(lensProg.program);
        gl.bindVertexArray(lensVao);

        const lu = lensProg.uniforms;
        const narrowFactor = Math.min(1, Math.max(0.26, (width - 260) / 440));
        const flatHalf = Math.min(width * 0.42, (m.widths[0] ?? width * 0.4) * 0.5);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fboTex);
        gl.uniform1i(lu.tScene, 0);
        gl.uniform2f(lu.uResolution, width, height);
        gl.uniform1f(lu.uDpr, dpr);
        gl.uniform2f(lu.uCenter, width * 0.5, homeY);
        gl.uniform1f(lu.uFlatHalf, flatHalf);
        gl.uniform1f(lu.uFlow, (reducedMotion ? 0 : bend * narrowFactor) * width * 0.34);
        gl.uniform1f(lu.uDispersion, (reducedMotion ? 0 : dispersion * narrowFactor) * width * 0.056);
        gl.uniform1f(lu.uStrength, 1 - focusEase);
        gl.uniform1f(lu.uTime, waveTime);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      // Cursor affordance: zoom-in over a card, zoom-out while enlarged.
      let nextHover = "";
      if (pointer.over && !pointer.dragging && focusOnClickRef.current) {
        const hit = instances.find(
          (inst) => pointer.x >= inst.x0 && pointer.x <= inst.x1 && pointer.y >= inst.y0 && pointer.y <= inst.y1
        );
        if (focus.target > 0) nextHover = "close";
        else if (hit) nextHover = "open";
      }
      if (nextHover !== hover) {
        hover = nextHover;
        if (hover) container.setAttribute("data-hover", hover);
        else container.removeAttribute("data-hover");
      }

      if (visible && !document.hidden && (animating || dirty || pointer.down || ambientFloat)) {
        raf = requestAnimationFrame(frame);
      }
    };

    const start = () => {
      // IntersectionObserver is a power-saving hint only: an explicit
      // interaction must always wake the loop, even if the observer has not
      // reported visibility yet (cold deep-link straight to /#works).
      if (raf || !alive) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const localPt = (e: { clientX: number; clientY: number }) => {
      const r = container.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== undefined && e.button > 0) return;
      // The stage listens natively, while the nav buttons stop propagation
      // through React's delegated handlers — which run too late to stop this
      // native bubble listener. Ignore presses that originate on the buttons
      // so a click doesn't also run the card hit-test (and double-step).
      if (e.target instanceof Element && e.target.closest(".flex-carousel__nav")) return;
      const [x, y] = localPt(e);
      pointer.down = true;
      pointer.id = e.pointerId;
      pointer.touch = e.pointerType === "touch";
      pointer.startX = x;
      pointer.startY = y;
      pointer.x = x;
      pointer.y = y;
      pointer.startPos = pos;
      pointer.dragging = false;
      pointer.samples = [{ x, t: performance.now() }];
      if (Math.abs(vel) > 40) {
        goal = pos;
        vel = 0;
      }
      dirty = true;
      start();
    };

    const onPointerMove = (e: PointerEvent) => {
      const [x, y] = localPt(e);
      pointer.x = x;
      pointer.y = y;
      pointer.over = true;
      if (pointer.down && e.pointerId === pointer.id) {
        const dx = x - pointer.startX;
        const dy = y - pointer.startY;
        const slop = pointer.touch ? 10 : 5;
        if (!pointer.dragging) {
          if (pointer.touch && Math.abs(dy) > slop && Math.abs(dy) > Math.abs(dx)) {
            pointer.down = false;
            return;
          }
          if (Math.abs(dx) > slop) {
            pointer.dragging = true;
            pointer.startX = x;
            pointer.startPos = pos;
            if (scrollMode) dragOwned = true;
            closeFocus();
            try {
              container.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            container.setAttribute("data-dragging", "");
          }
        }
        if (pointer.dragging) {
          pos = pointer.startPos - (x - pointer.startX);
          goal = pos;
          vel = 0;
          if (scrollMode) {
            const m = calcMetrics();
            // When dragging past card N onto card 1 (or backwards from 1 onto N),
            // rebase by an exact loop multiple so rendered cards stay seamlessly
            // under the cursor while page scroll + WakeSlider roll back to 0/1.
            rebaseLoop(m, pos);
            onDragProgressRef.current?.(progressFromPos(m, pos));
          }
          const now = performance.now();
          pointer.samples.push({ x, t: now });
          while (pointer.samples.length > 2 && now - pointer.samples[0].t > 100) pointer.samples.shift();
          dirty = true;
          start();
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointer.down || e.pointerId !== pointer.id) return;
      pointer.down = false;
      container.removeAttribute("data-dragging");
      const m = calcMetrics();
      if (pointer.dragging) {
        pointer.dragging = false;
        if (scrollMode) {
          // In scroll mode the page owns the gesture, so the drag settles on the
          // nearest card and hands its canonical (loop-wrapped) position to the
          // page; the page seeks immediately and `progressTarget` agrees with
          // where we landed — no rebound when wrapping 11 → 1 or 1 → 11.
          const landing = snapPoint(m, pos);
          goal = landing;
          const canonicalLanding = rebaseLoop(m, landing);
          goal = canonicalLanding;
          vel = 0;
          mode = "spring";
          lastDragEnd = performance.now();
          onDragProgressRef.current?.(progressFromPos(m, canonicalLanding));
          // Stay in control until the page has caught up (or a short grace
          // period passes, in case it can't).
          dragOwned = true;
          dragOwnedUntil = lastDragEnd + 400;
          start();
          return;
        }
        const now = performance.now();
        const first = pointer.samples[0];
        const lastS = pointer.samples[pointer.samples.length - 1];
        let velocity = 0;
        if (first && lastS && lastS.t > first.t && now - lastS.t < 75) {
          velocity = -((lastS.x - first.x) / (lastS.t - first.t)) * 1000;
        }
        vel = velocity;
        const landing = snapPoint(m, pos + velocity * 0.3);
        goal = landing;
        if (Math.abs(velocity) > 380 && Math.abs(landing - pos) < 1) {
          stepBy(velocity > 0 ? 1 : -1);
        }
        mode = "spring";
        start();
        return;
      }

      // Scroll mode's click handling runs through onStageClick; a plain tap
      // here must not also hit-test.
      if (scrollMode) return;

      // Click hit-test. While a card is enlarged, any click shrinks it back —
      // opening the project is the Visit button's job.
      const [x, y] = localPt(e);
      const hit = instances.find((inst) => x >= inst.x0 && x <= inst.x1 && y >= inst.y0 && y <= inst.y1);
      if (focus.target > 0) {
        closeFocus();
        return;
      }
      if (!hit) return;
      if (hit.index === activeIndex && Math.abs(goal - pos) < 3) {
        const targetItem = itemsRef.current[hit.index];
        if (targetItem) onSelectRef.current?.(hit.index, targetItem);
        if (focusOnClickRef.current) openFocus(hit.index);
      } else {
        const rel = (hit.x0 + hit.x1) / 2 - width / 2;
        goal = snapPoint(m, pos + rel);
        mode = "spring";
        if (focusOnClickRef.current) focus.pending = hit.index;
        start();
      }
    };

    const onPointerLeave = () => {
      pointer.over = false;
      dirty = true;
      start();
    };

    const onWheel = (e: WheelEvent) => {
      // Only capture intentional horizontal trackpad swipes or Shift+Wheel so vertical page scroll stays untouched
      let dx = e.deltaX;
      let dy = e.deltaY;
      if (e.shiftKey && Math.abs(dx) < Math.abs(dy)) {
        dx = dy;
        dy = 0;
      }
      if (Math.abs(dx) <= Math.abs(dy) || Math.abs(dx) < 2) return;
      e.preventDefault();
      const delta = Math.max(-120, Math.min(120, dx));
      goal += delta * 1.3;
      mode = "wheel";
      wheelAt = performance.now();
      dirty = true;
      start();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        closeFocus();
        stepBy(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        closeFocus();
        stepBy(-1);
      } else if (e.key === "Escape") {
        if (closeFocus()) e.preventDefault();
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (focus.target > 0) {
          // Second activation of the enlarged card puts it back.
          closeFocus();
          return;
        }
        if (activeIndex < 0) return;
        const targetItem = itemsRef.current[activeIndex];
        if (targetItem) onSelectRef.current?.(activeIndex, targetItem);
        if (focusOnClickRef.current) openFocus(activeIndex);
      }
    };

    // Scroll-driven mode: the page (not the carousel) owns the gesture.
    const onScroll = () => {
      if (!alive) return;
      const m = calcMetrics();
      // While a drag owns the gallery, the scroll events arriving are the ones
      // that drag itself caused — they must not reset `goal` mid-flight.
      if (!dragOwned) {
        const nextGoal = progressTarget(m);
        if (focus.target > 0 && Math.abs(nextGoal - pos) > 36) closeFocus();
        goal = nextGoal;
      }
      mode = "spring";
      dirty = true;
      start();
    };

    // Scroll-driven mode keeps the center-card click shortcut: the first click
    // enlarges the card in place, a second click anywhere shrinks it back.
    // Opening the project is left to the Visit button.
    const onStageClick = (e: MouseEvent) => {
      if (performance.now() - lastDragEnd < 160) return;
      if (e.target instanceof Element && e.target.closest("a, button")) return;
      const [x, y] = localPt(e);
      const hit = instances.find((inst) => x >= inst.x0 && x <= inst.x1 && y >= inst.y0 && y <= inst.y1);
      if (focus.target > 0) {
        closeFocus();
        return;
      }
      if (!hit || hit.index !== activeIndex) return;
      const targetItem = itemsRef.current[hit.index];
      if (targetItem) onSelectRef.current?.(hit.index, targetItem);
      if (focusOnClickRef.current) openFocus(hit.index);
    };

    const ro = new ResizeObserver(() => {
      resizePending = true;
      if (scrollMode) onScroll();
      start();
    });
    ro.observe(container);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        dirty = true;
        start();
      }
    });
    io.observe(container);

    if (scrollMode) {
      window.addEventListener("scroll", onScroll, { passive: true });
      container.addEventListener("click", onStageClick);
      // Pointer drags temporarily take over the gallery and ease back to the
      // page scroll target on release (drag handlers share the normal ones —
      // onPointerUp switches on `scrollMode` for the release behaviour).
      container.addEventListener("pointerdown", onPointerDown);
      container.addEventListener("pointermove", onPointerMove);
      container.addEventListener("pointerup", onPointerUp);
      container.addEventListener("pointercancel", onPointerUp);
    } else {
      container.addEventListener("pointerdown", onPointerDown);
      container.addEventListener("pointermove", onPointerMove);
      container.addEventListener("pointerup", onPointerUp);
      container.addEventListener("pointercancel", onPointerUp);
      container.addEventListener("wheel", onWheel, { passive: false });
    }
    const onVisibility = () => {
      if (document.hidden) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      } else if (visible) {
        dirty = true;
        start();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Keyboard and hover state apply in both modes.
    container.addEventListener("keydown", onKeyDown);
    container.addEventListener("pointerleave", onPointerLeave);

    slots = itemsRef.current.map(makeSlot);
    resnap = true;
    focus.target = 0;
    focus.t = 0;
    focus.v = 0;
    focus.pending = -1;
    setFocusOpen(false);
    start();

    return () => {
      alive = false;
      controlsRef.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      container.removeEventListener("click", onStageClick);
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointercancel", onPointerUp);
      container.removeEventListener("pointerleave", onPointerLeave);
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibility);
      slots.forEach((s) => s.dispose());
      if (!gl.isContextLost()) {
        gl.deleteFramebuffer(fbo);
        gl.deleteTexture(fboTex);
        gl.deleteBuffer(cardBuf);
        gl.deleteVertexArray(cardVao);
        gl.deleteVertexArray(lensVao);
        gl.deleteProgram(cardProg.program);
        gl.deleteProgram(lensProg.program);
      }
      canvas.remove();
    };
  }, [itemsKey, cardHeight, gap, radius, bend, dispersion, scrollMode]);

  const current = items[active] || items[0];

  if (fallbackMode) {
    return (
      <div className="flex-carousel-fallback">
        {items.map((item) => (
          <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer" className="fc-fallback-card">
            <img src={item.src} alt={item.alt || item.title} loading="lazy" />
            <div className="fc-fallback-meta">
              <strong>{item.title}</strong>
              {item.subtitle && <span>{item.subtitle}</span>}
            </div>
          </a>
        ))}
      </div>
    );
  }

  return (
    <div
      className={`flex-carousel-shell${scrollMode ? " is-scroll-driven" : ""}${className ? ` ${className}` : ""}`}
      data-focus={focusOpen ? "open" : undefined}
      style={style}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const nx = (event.clientX - rect.left) / Math.max(1, rect.width);
        const next = nx > 0.12 && nx < 0.88 ? "true" : "false";
        if (event.currentTarget.dataset.info !== next) event.currentTarget.dataset.info = next;
      }}
      onPointerLeave={(event) => {
        event.currentTarget.dataset.info = "false";
      }}
    >
      <div
        ref={stageRef}
        className="flex-carousel"
        role="region"
        aria-roledescription="carousel"
        aria-label="Selected works carousel"
        tabIndex={0}
      >
        {!scrollMode && (
          <button
            type="button"
            className="flex-carousel__nav flex-carousel__nav--prev"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              controlsRef.current?.step(-1);
            }}
            aria-label="Previous work"
          >
            ←
          </button>
        )}
        {!scrollMode && (
          <button
            type="button"
            className="flex-carousel__nav flex-carousel__nav--next"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              controlsRef.current?.step(1);
            }}
            aria-label="Next work"
          >
            →
          </button>
        )}
      </div>

      {current && (
        <div ref={infoRef} className="flex-carousel__info" data-focus={focusOpen ? "open" : undefined}>
          <div className="flex-carousel__meta-row">
            <span className="flex-carousel__count">
              <Digits value={active + 1} />
              <span className="flex-carousel__slash">/</span>
              <span>{String(items.length).padStart(2, "0")}</span>
            </span>
            <h3 key={current.id} className="flex-carousel__heading">
              {current.title}
            </h3>
          </div>
          {current.subtitle && (
            <p key={`${current.id}-sub`} className="flex-carousel__desc">
              {current.subtitle}
            </p>
          )}
          <div className="flex-carousel__actions">
            {current.url && (
              <StarBorder
                onClick={() => onOpenRef.current?.(current)}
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
            )}
          </div>
          {!scrollMode && (
            <div className="flex-carousel__dots" role="tablist" aria-label="Works selector">
              {items.map((it, idx) => (
                <button
                  key={it.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === active}
                  aria-label={it.title}
                  className={`flex-carousel__dot${idx === active ? " is-active" : ""}`}
                  onClick={() => controlsRef.current?.goTo(idx)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FlexCarousel;
