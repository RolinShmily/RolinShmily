import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";

export interface ParticlePortraitProps {
  src: string;
  alt?: string;
  /** Horizontal focal point of the cover crop (0 = left, 1 = right). */
  focusX?: number;
  /** Vertical focal point of the cover crop (0 = top, 1 = bottom). */
  focusY?: number;
  /** Upper bound on the number of sampled particles. */
  density?: number;
  className?: string;
}

interface Point {
  nx: number;
  ny: number;
  lum: number;
  phase: number;
  amp: number;
  key: number;
  color: string;
  size: number;
}

const clamp01 = (value: number): number => (value < 0 ? 0 : value > 1 ? 1 : value);

const QUANT = 32;

/**
 * Character art rendered as a living particle field.
 *
 * The illustration is sampled once into a few thousand points. Each point keeps
 * a muted version of its original colour (pink guitar, cyan rim light, ink
 * silhouette) so the figure still reads as the character rather than a filter
 * over a photo. The field drifts idly, yields to the pointer with a spring, and
 * bursts outward on click. Canvas 2D only — no extra WebGL context.
 */
export const ParticlePortrait: React.FC<ParticlePortraitProps> = ({
  src,
  alt = "",
  focusX = 0.5,
  focusY = 0.08,
  density = 9000,
  className = "",
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return undefined;

    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setFailed(true);
      return undefined;
    }

    const section = wrap.closest("section") as HTMLElement | null;
    const interactionEl: HTMLElement | Window = section ?? window;

    let disposed = false;
    let raf = 0;
    let running = false;
    let visible = true;
    let pageVisible = !document.hidden;
    let introStart = 0;

    let points: Point[] = [];
    let baseX = new Float32Array(0);
    let baseY = new Float32Array(0);
    let posX = new Float32Array(0);
    let posY = new Float32Array(0);
    let velX = new Float32Array(0);
    let velY = new Float32Array(0);

    let width = 1;
    let height = 1;
    let dpr = 1;
    let imgW = 1;
    let imgH = 1;

    let clickX = 0;
    let clickY = 0;
    let lastClickAt = -1e9;

    const pointer = { x: 0, y: 0, active: false };

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(2_600_000 / (width * height)));
      canvas.width = Math.max(2, Math.round(width * dpr));
      canvas.height = Math.max(2, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const scale = Math.max(width / imgW, height / imgH);
      const dw = imgW * scale;
      const dh = imgH * scale;
      const ox = (width - dw) * focusX;
      const oy = (height - dh) * focusY;

      for (let i = 0; i < points.length; i += 1) {
        const bx = points[i].nx * dw + ox;
        const by = points[i].ny * dh + oy;
        baseX[i] = bx;
        baseY[i] = by;
        if (!running) {
          posX[i] = bx;
          posY[i] = by;
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) draw(performance.now());
    };

    const build = (image: HTMLImageElement) => {
      const sampleW = 300;
      const sampleH = Math.max(1, Math.round((image.naturalHeight / Math.max(1, image.naturalWidth)) * sampleW));

      const off = document.createElement("canvas");
      off.width = sampleW;
      off.height = sampleH;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) {
        setFailed(true);
        return;
      }
      octx.drawImage(image, 0, 0, sampleW, sampleH);
      const data = octx.getImageData(0, 0, sampleW, sampleH).data;

      imgW = sampleW;
      imgH = sampleH;

      const candidates: Point[] = [];
      const stride = 1;

      // The illustration sits on a flat midnight-navy field. Measure it from
      // the four corners and drop every sample within that colour's noise
      // radius, otherwise the whole backdrop turns into a grain wall.
      let bgR = 0;
      let bgG = 0;
      let bgB = 0;
      for (let c = 0; c < 4; c += 1) {
        const cx = c & 1 ? sampleW - 1 : 0;
        const cy = c & 2 ? sampleH - 1 : 0;
        const ci = (cy * sampleW + cx) * 4;
        bgR += data[ci];
        bgG += data[ci + 1];
        bgB += data[ci + 2];
      }
      bgR /= 4;
      bgG /= 4;
      bgB /= 4;

      for (let y = 0; y < sampleH; y += stride) {
        for (let x = 0; x < sampleW; x += stride) {
          const i = (y * sampleW + x) * 4;
          if (data[i + 3] < 110) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          if (lum < 0.1) continue;
          const dr = r - bgR;
          const dg = g - bgG;
          const db = b - bgB;
          if (dr * dr + dg * dg + db * db < 900) continue;
          const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
          // Dark, colourless pixels read as the page background: drop them.
          if (lum < 0.18 && chroma < 0.1) continue;

          // Desaturate ~30%, lift the mid-tones so the figure separates from
          // the page, then quantise per channel so neighbours batch.
          const l = lum * 255;
          const lift = (c: number) => Math.min(255, Math.pow((l + (c - l) * 0.7) / 255, 0.82) * 255);
          const qr = Math.round(lift(r) / QUANT) * QUANT;
          const qg = Math.round(lift(g) / QUANT) * QUANT;
          const qb = Math.round(lift(b) / QUANT) * QUANT;
          const cr = Math.min(255, qr);
          const cg = Math.min(255, qg);
          const cb = Math.min(255, qb);

          candidates.push({
            nx: x / sampleW,
            ny: y / sampleH,
            lum,
            phase: Math.random() * Math.PI * 2,
            amp: 0.5 + Math.random() * 2,
            key: (cr << 16) | (cg << 8) | cb,
            color: `rgb(${cr}, ${cg}, ${cb})`,
            size: lum > 0.5 ? 1.5 : lum > 0.28 ? 1.2 : 1,
          });
        }
      }

      const narrow = window.innerWidth < 900;
      const limit = Math.round(density * (narrow ? 0.55 : 1));
      if (candidates.length > limit) {
        // Random decimation weighted toward bright pixels keeps the figure
        // legible without clustering dense areas.
        const filtered: Point[] = [];
        const keepRatio = limit / candidates.length;
        for (let i = 0; i < candidates.length; i += 1) {
          const p = candidates[i];
          if (p.lum > 0.5 || Math.random() < keepRatio) filtered.push(p);
        }
        points = filtered;
      } else {
        points = candidates;
      }

      // Batch by colour bucket so fillStyle changes only when the bucket does.
      points.sort((a, b) => a.key - b.key);

      const count = points.length;
      baseX = new Float32Array(count);
      baseY = new Float32Array(count);
      posX = new Float32Array(count);
      posY = new Float32Array(count);
      velX = new Float32Array(count);
      velY = new Float32Array(count);

      resize();
      introStart = performance.now();
      start();
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = 0.94;

      const intro = introStart ? clamp01((now - introStart) / 1200) : 1;
      const introEase = 1 - Math.pow(1 - intro, 3);
      const pointerR = Math.max(90, Math.min(width, height) * 0.26);
      const pointerR2 = pointerR * pointerR;
      const burstT = now - lastClickAt;
      const burstLive = burstT < 900;

      let currentKey = -1;
      for (let i = 0; i < points.length; i += 1) {
        const p = points[i];

        const idleX = Math.sin(now * 0.00062 + p.phase) * p.amp;
        const idleY = Math.cos(now * 0.00051 + p.phase * 1.31) * p.amp * 0.8;

        let ax = (baseX[i] + idleX - posX[i]) * 0.085;
        let ay = (baseY[i] + idleY - posY[i]) * 0.085;

        if (pointer.active) {
          const dx = posX[i] - pointer.x;
          const dy = posY[i] - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < pointerR2) {
            const dist = Math.sqrt(d2) || 0.001;
            const force = (1 - dist / pointerR) * 1.7;
            ax += (dx / dist) * force;
            ay += (dy / dist) * force;
          }
        }

        if (burstLive) {
          const dx = posX[i] - clickX;
          const dy = posY[i] - clickY;
          const d2 = dx * dx + dy * dy;
          if (d2 < 90_000) {
            const dist = Math.sqrt(d2) || 0.001;
            const force = (1 - dist / 300) * (1 - burstT / 900) * 6;
            ax += (dx / dist) * force;
            ay += (dy / dist) * force;
          }
        }

        velX[i] = (velX[i] + ax) * 0.86;
        velY[i] = (velY[i] + ay) * 0.86;
        posX[i] += velX[i];
        posY[i] += velY[i];

        let px = posX[i];
        let py = posY[i];

        if (intro < 1) {
          const scatterX = Math.sin(i * 2.17) * 130;
          const scatterY = Math.cos(i * 1.73) * 95;
          const local = clamp01(introEase * 1.5 - p.lum * 0.5);
          px += scatterX * (1 - local);
          py += scatterY * (1 - local);
        }

        if (p.key !== currentKey) {
          currentKey = p.key;
          ctx.fillStyle = p.color;
        }
        ctx.fillRect(px, py, p.size, p.size);

        if ((i & 31) === 0) {
          ctx.globalAlpha = 0.075;
          ctx.beginPath();
          ctx.arc(px, py, p.size + 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.94;
        }
      }

      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      raf = 0;
      if (disposed) return;
      if (!visible || !pageVisible) {
        running = false;
        return;
      }
      draw(now);
      running = true;
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (disposed || running || !points.length) return;
      if (!visible || !pageVisible) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      running = false;
      if (points.length) draw(performance.now());
    };

    const toLocal = (event: PointerEvent) => {
      const rect = wrap.getBoundingClientRect();
      return [event.clientX - rect.left, event.clientY - rect.top] as const;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const [x, y] = toLocal(event);
      if (x < 0 || y < 0 || x > width || y > height) {
        pointer.active = false;
        return;
      }
      pointer.x = x;
      pointer.y = y;
      pointer.active = true;
      start();
    };

    const onPointerLeave = () => {
      pointer.active = false;
      start();
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest("a, button, input, textarea, select, [role='dialog']")) return;
      const [x, y] = toLocal(event);
      if (x < 0 || y < 0 || x > width || y > height) return;
      clickX = x;
      clickY = y;
      lastClickAt = performance.now();
      pointer.x = x;
      pointer.y = y;
      pointer.active = true;
      start();
    };

    let resizeRaf = 0;
    const observer = new ResizeObserver(() => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        resize();
        start();
      });
    });
    observer.observe(wrap);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
        else stop();
      },
      { threshold: 0.01 }
    );
    io.observe(wrap);

    const onVisibility = () => {
      pageVisible = !document.hidden;
      if (pageVisible) start();
      else stop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    interactionEl.addEventListener("pointermove", onPointerMove as EventListener, { passive: true });
    interactionEl.addEventListener("pointerdown", onPointerDown as EventListener, { passive: true });
    interactionEl.addEventListener("pointerleave", onPointerLeave as EventListener);
    interactionEl.addEventListener("pointercancel", onPointerLeave as EventListener);

    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      if (!disposed) build(image);
    };
    image.onerror = () => {
      if (!disposed) setFailed(true);
    };
    image.src = src;

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      observer.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      interactionEl.removeEventListener("pointermove", onPointerMove as EventListener);
      interactionEl.removeEventListener("pointerdown", onPointerDown as EventListener);
      interactionEl.removeEventListener("pointerleave", onPointerLeave as EventListener);
      interactionEl.removeEventListener("pointercancel", onPointerLeave as EventListener);
      image.onload = null;
      image.onerror = null;
    };
  }, [src, focusX, focusY, density, reducedMotion]);

  return (
    <div ref={wrapRef} className={`particle-portrait${className ? ` ${className}` : ""}`}>
      {failed || reducedMotion ? (
        <img src={src} alt={alt} className="particle-portrait__fallback" aria-hidden={alt ? undefined : "true"} />
      ) : (
        <canvas ref={canvasRef} className="particle-portrait__canvas" aria-hidden="true" />
      )}
    </div>
  );
};

export default ParticlePortrait;
