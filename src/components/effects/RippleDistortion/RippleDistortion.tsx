/**
 * RippleDistortion — ported from React Bits (https://www.reactbits.dev/c/animations/ripple-distortion)
 * Copyright (c) 2026 David Haz — MIT + Commons Clause License Condition v1.0.
 * See THIRD_PARTY_NOTICES.md. Local modifications: rendering pauses while the
 * element is offscreen or the tab is hidden; static image fallback on context loss.
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Renderer, Program, Mesh, Geometry, Triangle, Texture, RenderTarget } from 'ogl';
import './RippleDistortion.css';

const MAX_WAVES = 100;
const QUALITY_SCALE: Record<string, number> = { low: 0.4, medium: 0.7, high: 1 };
const IDENTITY_AFFINE: [number, number, number, number, number, number] = [1, 0, 0, 0, 1, 0];
const START_SCALE = 1.5;
const LIFE_CONSTANT = Math.log(500);

const waveVertex = `
precision highp float;

attribute vec2 position;
attribute vec2 uv;
attribute vec2 iOffset;
attribute vec2 iScale;
attribute float iOpacity;

varying vec2 vUv;
varying float vOpacity;

void main() {
  vUv = uv;
  vOpacity = iOpacity;
  gl_Position = vec4(iOffset + position * iScale, 0.0, 1.0);
}
`;

const waveFragment = `
precision highp float;

varying vec2 vUv;
varying float vOpacity;

uniform float uRings;

const float PI = 3.141592653589793;
const float EDGE = 0.006737947;

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = dot(p, p);
  if (r > 1.0) discard;

  float brush = (exp(-r * 5.0) - EDGE) / (1.0 - EDGE);

  brush *= 0.55 + 0.45 * cos(sqrt(r) * PI * 2.0 * uRings);

  gl_FragColor = vec4(vec3(brush * vOpacity * vOpacity), 1.0);
}
`;

const screenVertex = `
precision highp float;
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const compositeFragment = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uTexture;
uniform sampler2D uTexture2;
uniform sampler2D uDisplacement;
uniform vec2 uResolution;
uniform vec2 uTextureSize;
uniform vec2 uTexel;
uniform vec3 uTint;
uniform vec3 uHighlight;
uniform vec3 uRevealA;
uniform vec3 uRevealB;
uniform float uStrength;
uniform float uSwirl;
uniform float uDispersion;
uniform float uGlint;
uniform float uTintAmount;
uniform float uGrayscale;
uniform float uFocus;

const float TAU = 6.283185307179586;

vec2 coverUV(vec2 uv) {
  vec2 safe = max(uTextureSize, vec2(1.0));
  vec2 s = uResolution / safe;
  vec2 scaledSize = safe * max(s.x, s.y);
  // uFocus shifts the crop vertically. ogl textures flip Y, so v = 0 is the
  // BOTTOM of the image: 0 anchors the bottom edge, 1 anchors the top edge.
  vec2 offset = (uResolution - scaledSize) * vec2(0.5, uFocus);
  return (uv * uResolution - offset) / scaledSize;
}

/**
 * Maps a base-layer texture coordinate to the reveal texture, applying the
 * pixel-space affine (base pixel -> reveal pixel). The affine is expressed in
 * y-down pixel space, so v is flipped on the way in and on the way out.
 */
vec2 revealUV(vec2 base) {
  vec2 p = vec2(base.x, 1.0 - base.y) * uTextureSize;
  vec2 q = vec2(
    uRevealA.x * p.x + uRevealA.y * p.y + uRevealA.z,
    uRevealB.x * p.x + uRevealB.y * p.y + uRevealB.z
  );
  return vec2(q.x / uTextureSize.x, 1.0 - q.y / uTextureSize.y);
}

void main() {
  float amount = texture2D(uDisplacement, vUv).r;
  vec2 base = coverUV(vUv);

  // Soft-saturate additive wave energy so rapid pointer sweeps never violently
  // twist or teleport the revealed colour portrait away from the sketch.
  float wave = amount / (1.0 + amount * 0.85);
  float theta = wave * uSwirl * TAU;
  vec2 dir = vec2(sin(theta), cos(theta));
  vec2 push = dir * wave * uStrength;
  vec2 src = base + push;
  // Keep the revealed colour artwork tightly registered to the base sketch so
  // brushing ripples parts the monochrome layer to uncover the same figure in place.
  vec2 revealSrcUv = base + push * 0.24;

  // Base layer: the first texture, optionally desaturated and tinted. It is
  // the always-visible rest state.
  vec3 baseCol = texture2D(uTexture, src).rgb;
  float luma = dot(baseCol, vec3(0.2126, 0.7152, 0.0722));
  vec3 baseLayer = mix(baseCol, vec3(luma), uGrayscale);
  if (uTintAmount > 0.001) {
    baseLayer = mix(baseLayer, uTint * (0.35 + luma * 1.15), uTintAmount);
  }

  // Reveal layer: second texture warped by the registration affine so its
  // features sit directly on top of the base layer's.
  vec3 revealCol = texture2D(uTexture2, revealUV(revealSrcUv)).rgb;
  if (uDispersion > 0.001) {
    float split = uDispersion * 0.25;
    revealCol.r = texture2D(uTexture2, revealUV(revealSrcUv + push * split)).r;
    revealCol.b = texture2D(uTexture2, revealUV(revealSrcUv - push * split)).b;
  }

  // Wherever the brush has passed (amount > 0), the reveal layer shows.
  float reach = smoothstep(0.015, 0.28, amount);
  vec3 color = mix(baseLayer, revealCol, reach);

  if (uGlint > 0.001) {
    float ex = texture2D(uDisplacement, vUv + vec2(uTexel.x, 0.0)).r - texture2D(uDisplacement, vUv - vec2(uTexel.x, 0.0)).r;
    float ey = texture2D(uDisplacement, vUv + vec2(0.0, uTexel.y)).r - texture2D(uDisplacement, vUv - vec2(0.0, uTexel.y)).r;
    vec3 normal = normalize(vec3(-ex * 26.0, -ey * 26.0, 1.0));
    vec3 light = normalize(vec3(-0.35, 0.55, 1.0));
    float spec = pow(max(dot(normal, light), 0.0), 22.0);
    float flatSpec = pow(max(light.z, 0.0), 22.0);
    color += uHighlight * clamp((spec - flatSpec) / max(1.0 - flatSpec, 0.0001), 0.0, 1.0) * uGlint;
  }

  gl_FragColor = vec4(color, 1.0);
}
`;

type RippleTrigger = 'hover' | 'click' | 'both';
type RippleQuality = 'low' | 'medium' | 'high';

export interface RippleDistortionProps {
  src?: string;
  /**
   * Second texture shown wherever the brush has passed. Defaults to `src`,
   * which collapses back to the single-texture behaviour. Must have the same
   * pixel dimensions as `src` — the cover crop reads one shared uTextureSize.
   */
  revealSrc?: string;
  /**
   * Pixel-space affine registering the reveal texture onto the base one:
   * base pixel (x, y) maps to reveal pixel
   * (a·x + b·y + tx, c·x + d·y + ty), as [a, b, tx, c, d, ty].
   * Defaults to the identity [1, 0, 0, 0, 1, 0].
   */
  revealAffine?: [number, number, number, number, number, number];
  brushSize?: number;
  strength?: number;
  swirl?: number;
  rings?: number;
  spread?: number;
  fade?: number;
  spacing?: number;
  dispersion?: number;
  glint?: number;
  tint?: string;
  tintAmount?: number;
  grayscale?: boolean;
  highlightColor?: string;
  trigger?: RippleTrigger;
  clickStrength?: number;
  quality?: RippleQuality;
  enabled?: boolean;
  /**
   * Vertical focal point of the cover crop. Because ogl textures flip Y,
   * 0 anchors the bottom edge of the source and 1 anchors the top edge.
   */
  focusY?: number;
  className?: string;
  style?: CSSProperties;
}

interface WaveConfig {
  brushSize: number;
  spread: number;
  fade: number;
  spacing: number;
  clickStrength: number;
  trigger: RippleTrigger;
  enabled: boolean;
}

interface Wave {
  x: number;
  y: number;
  scale: number;
  target: number;
  size: number;
  opacity: number;
}

interface CompositeUniforms {
  uTexture: { value: Texture };
  uTexture2: { value: Texture };
  uDisplacement: { value: Texture };
  uResolution: { value: [number, number] };
  uTextureSize: { value: [number, number] };
  uTexel: { value: [number, number] };
  uTint: { value: [number, number, number] };
  uHighlight: { value: [number, number, number] };
  uRevealA: { value: [number, number, number] };
  uRevealB: { value: [number, number, number] };
  uStrength: { value: number };
  uSwirl: { value: number };
  uDispersion: { value: number };
  uGlint: { value: number };
  uTintAmount: { value: number };
  uGrayscale: { value: number };
  uFocus: { value: number };
  [key: string]: { value: unknown };
}

interface WaveUniforms {
  uRings: { value: number };
  [key: string]: { value: unknown };
}

interface RippleUniforms {
  wave: WaveUniforms;
  composite: CompositeUniforms;
}

const hexToRGB = (hex: string): [number, number, number] => {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(c => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [1, 1, 1];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const RippleDistortion = ({
  src = 'https://images.unsplash.com/photo-1782977389500-dd7adad33ebe?q=80&w=3416&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
  revealSrc,
  revealAffine = IDENTITY_AFFINE,
  brushSize = 150,
  strength = 0.2,
  swirl = 1,
  rings = 4,
  spread = 5,
  fade = 3,
  spacing = 15,
  dispersion = 0,
  glint = 0,
  tint = '#a855f7',
  tintAmount = 0.1,
  grayscale = true,
  highlightColor = '#ffffff',
  trigger = 'hover',
  clickStrength = 2,
  quality = 'low',
  enabled = true,
  focusY = 0.5,
  className = '',
  style
}: RippleDistortionProps) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const configRef = useRef<WaveConfig>({} as WaveConfig);
  const uniformsRef = useRef<RippleUniforms | null>(null);
  const wakeRef = useRef<(() => void) | null>(null);
  const [fallback, setFallback] = useState(false);

  configRef.current = { brushSize, spread, fade, spacing, clickStrength, trigger, enabled };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    setFallback(false);

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: Renderer;
    try {
      renderer = new Renderer({
        alpha: false,
        antialias: false,
        dpr: Math.min(window.devicePixelRatio || 1, 2)
      });
    } catch (error) {
      console.warn('RippleDistortion: WebGL unavailable, showing static fallback.', error);
      setFallback(true);
      return undefined;
    }
    const gl = renderer.gl;
    gl.clearColor(0, 0, 0, 1);
    const canvas = gl.canvas;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    mount.appendChild(canvas);

    const textureOptions = {
      generateMipmaps: false,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
      wrapS: gl.CLAMP_TO_EDGE,
      wrapT: gl.CLAMP_TO_EDGE
    };
    const imageTexture = new Texture(gl, textureOptions);
    const revealTexture = new Texture(gl, textureOptions);

    let disposed = false;
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      if (disposed) return;
      imageTexture.image = image;
      compositeUniforms.uTextureSize.value = [image.naturalWidth || 1, image.naturalHeight || 1];
      // The crop maths depends on uTextureSize, so redraw once the real
      // dimensions are known — otherwise the first frames keep the [1, 1]
      // placeholder crop and the picture sits misregistered.
      resizePending = true;
      dirty = true;
      start();
    };
    image.src = src;

    // The reveal layer shares uTextureSize with the base, so it must carry the
    // same pixel dimensions. Its own onload only needs to hand ogl the image
    // and ask for one redraw.
    const revealImage = new window.Image();
    revealImage.crossOrigin = 'anonymous';
    revealImage.decoding = 'async';
    revealImage.onload = () => {
      if (disposed) return;
      revealTexture.image = revealImage;
      resizePending = true;
      dirty = true;
      start();
    };
    revealImage.src = revealSrc || src;

    const offsets = new Float32Array(MAX_WAVES * 2);
    const scales = new Float32Array(MAX_WAVES * 2);
    const opacities = new Float32Array(MAX_WAVES);

    const waves: Wave[] = Array.from({ length: MAX_WAVES }, () => ({
      x: 0,
      y: 0,
      scale: START_SCALE,
      target: START_SCALE,
      size: 1,
      opacity: 0
    }));
    let current = 0;

    const geometry = new Geometry(gl, {
      position: { size: 2, data: new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]) },
      uv: { size: 2, data: new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]) },
      iOffset: { instanced: 1, size: 2, data: offsets },
      iScale: { instanced: 1, size: 2, data: scales },
      iOpacity: { instanced: 1, size: 1, data: opacities }
    });

    const waveUniforms: WaveUniforms = { uRings: { value: rings } };
    const waveProgram = new Program(gl, {
      vertex: waveVertex,
      fragment: waveFragment,
      uniforms: waveUniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      cullFace: false
    });
    waveProgram.setBlendFunc(gl.ONE, gl.ONE);
    const waveMesh = new Mesh(gl, { geometry, program: waveProgram, frustumCulled: false });

    const displacementTarget = new RenderTarget(gl, {
      width: 2,
      height: 2,
      depth: false,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
      wrapS: gl.CLAMP_TO_EDGE,
      wrapT: gl.CLAMP_TO_EDGE
    });

    const compositeUniforms: CompositeUniforms = {
      uTexture: { value: imageTexture },
      uTexture2: { value: revealTexture },
      uDisplacement: { value: displacementTarget.texture },
      uResolution: { value: [1, 1] },
      uTextureSize: { value: [1, 1] },
      uTexel: { value: [1, 1] },
      uTint: { value: hexToRGB(tint) },
      uHighlight: { value: hexToRGB(highlightColor) },
      uRevealA: { value: [revealAffine[0], revealAffine[1], revealAffine[2]] },
      uRevealB: { value: [revealAffine[3], revealAffine[4], revealAffine[5]] },
      uStrength: { value: strength },
      uSwirl: { value: swirl },
      uDispersion: { value: dispersion },
      uGlint: { value: glint },
      uTintAmount: { value: tintAmount },
      uGrayscale: { value: grayscale ? 1 : 0 },
      uFocus: { value: focusY }
    };

    const compositeMesh = new Mesh(gl, {
      geometry: new Triangle(gl),
      program: new Program(gl, {
        vertex: screenVertex,
        fragment: compositeFragment,
        uniforms: compositeUniforms,
        depthTest: false,
        depthWrite: false
      })
    });

    uniformsRef.current = { wave: waveUniforms, composite: compositeUniforms };

    let width = 1;
    let height = 1;

    let resizePending = false;
    let dirty = true;
    const resize = () => {
      width = Math.max(1, mount.clientWidth);
      height = Math.max(1, mount.clientHeight);
      renderer.setSize(width, height);
      compositeUniforms.uResolution.value = [width, height];

      const scale = QUALITY_SCALE[quality] || QUALITY_SCALE.high;
      const fieldW = Math.max(2, Math.round(width * scale));
      const fieldH = Math.max(2, Math.round(height * scale));
      displacementTarget.setSize(fieldW, fieldH);
      compositeUniforms.uTexel.value = [1 / fieldW, 1 / fieldH];
    };

    const ro = new ResizeObserver(() => {
      resizePending = true;
      dirty = true;
      start();
    });
    ro.observe(mount);
    resize();

    const setNewWave = (x: number, y: number, power: number) => {
      const cfg = configRef.current;
      const wave = waves[current];
      current = (current + 1) % MAX_WAVES;
      wave.x = x;
      wave.y = y;
      wave.scale = START_SCALE * power;
      wave.target = START_SCALE * Math.max(1, cfg.spread) * power;
      wave.size = Math.max(1, cfg.brushSize);
      wave.opacity = 1;
      dirty = true;
      start();
    };

    const localPoint = (clientX: number, clientY: number): [number, number] | null => {
      const rect = mount.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
        return null;
      }
      return [clientX - rect.left, rect.height - (clientY - rect.top)];
    };

    let previousX = 0;
    let previousY = 0;

    const onMove = (event: PointerEvent) => {
      if (!visible || document.hidden) return;
      const cfg = configRef.current;
      if (!cfg.enabled || reduceMotion || cfg.trigger === 'click') return;
      const point = localPoint(event.clientX, event.clientY);
      if (!point) return;
      const step = Math.max(1, cfg.spacing);
      if (Math.abs(point[0] - previousX) > step || Math.abs(point[1] - previousY) > step) {
        setNewWave(point[0], point[1], 1);
        previousX = point[0];
        previousY = point[1];
      }
    };

    const onDown = (event: PointerEvent) => {
      if (!visible || document.hidden) return;
      const cfg = configRef.current;
      if (!cfg.enabled || reduceMotion || cfg.trigger === 'hover') return;
      const point = localPoint(event.clientX, event.clientY);
      if (!point) return;
      setNewWave(point[0], point[1], Math.max(1, cfg.clickStrength));
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });

    let raf = 0;
    let previousTime = 0;
    let visible = false;

    const onContextLost = (event: Event) => {
      event.preventDefault();
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      previousTime = 0;
      setFallback(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);

    const loop = (now: number) => {
      raf = 0;
      if (disposed || !visible || document.hidden) {
        previousTime = 0;
        return;
      }
      if (resizePending) {
        resizePending = false;
        resize();
      }
      dirty = false;
      const delta = previousTime ? Math.min(0.05, (now - previousTime) / 1000) : 0;
      previousTime = now;
      const cfg = configRef.current;

      const growth = reduceMotion ? 0 : 1 - Math.exp(-delta * 1.09);
      const decay = reduceMotion ? 1 : Math.exp((-delta * LIFE_CONSTANT) / Math.max(0.15, cfg.fade));

      let activeWaves = false;
      for (let i = 0; i < MAX_WAVES; i += 1) {
        const wave = waves[i];
        if (wave.opacity <= 0) {
          opacities[i] = 0;
          continue;
        }

        wave.opacity *= decay;
        wave.scale += (wave.target - wave.scale) * growth;

        if (wave.opacity < 0.002) {
          wave.opacity = 0;
          opacities[i] = 0;
          continue;
        }

        activeWaves = true;
        const half = (wave.scale * wave.size) / 2;
        offsets[i * 2] = (wave.x / width) * 2 - 1;
        offsets[i * 2 + 1] = (wave.y / height) * 2 - 1;
        scales[i * 2] = (half / width) * 2;
        scales[i * 2 + 1] = (half / height) * 2;
        opacities[i] = wave.opacity;
      }

      geometry.attributes.iOffset.needsUpdate = true;
      geometry.attributes.iScale.needsUpdate = true;
      geometry.attributes.iOpacity.needsUpdate = true;

      renderer.render({ scene: waveMesh, target: displacementTarget, clear: true });
      renderer.render({ scene: compositeMesh });

      // Sleep rAF completely (0 FPS) once all ripples have settled.
      if (activeWaves || resizePending || dirty) {
        raf = requestAnimationFrame(loop);
      } else {
        previousTime = 0;
      }
    };

    const start = () => {
      if (!raf && !disposed && visible && !document.hidden) {
        previousTime = 0;
        raf = requestAnimationFrame(loop);
      }
    };
    wakeRef.current = () => {
      dirty = true;
      start();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
        previousTime = 0;
        return;
      }
      start();
    };

    const intersection = new IntersectionObserver(
      entries => {
        visible = entries.some(entry => entry.isIntersecting);
        if (visible) {
          dirty = true;
          start();
        } else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
          previousTime = 0;
        }
      },
      { threshold: 0.01 }
    );
    intersection.observe(mount);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      disposed = true;
      wakeRef.current = null;
      image.onload = null;
      revealImage.onload = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      uniformsRef.current = null;
      if (canvas.parentNode === mount) mount.removeChild(canvas);
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, revealSrc, quality]);

  useEffect(() => {
    const u = uniformsRef.current;
    if (!u) return;
    u.composite.uFocus.value = focusY;
    wakeRef.current?.();
  }, [focusY]);

  // Registration lives in its own effect so retuning the matrix never tears
  // down and rebuilds the GL context.
  useEffect(() => {
    const u = uniformsRef.current;
    if (!u) return;
    u.composite.uRevealA.value = [revealAffine[0], revealAffine[1], revealAffine[2]];
    u.composite.uRevealB.value = [revealAffine[3], revealAffine[4], revealAffine[5]];
    wakeRef.current?.();
  }, [revealAffine]);

  useEffect(() => {
    const u = uniformsRef.current;
    if (!u) return;
    u.wave.uRings.value = rings;
    u.composite.uStrength.value = strength;
    u.composite.uSwirl.value = swirl;
    u.composite.uDispersion.value = dispersion;
    u.composite.uGlint.value = glint;
    u.composite.uTintAmount.value = tintAmount;
    u.composite.uGrayscale.value = grayscale ? 1 : 0;
    u.composite.uHighlight.value = hexToRGB(highlightColor);
    u.composite.uTint.value = hexToRGB(tint);
    wakeRef.current?.();
  }, [rings, strength, swirl, dispersion, glint, tintAmount, grayscale, highlightColor, tint]);

  return (
    <div
      ref={mountRef}
      className={`ripple-distortion ${className}`.trim()}
      style={fallback ? { ...style, backgroundImage: `url(${JSON.stringify(src)})` } : style}
      data-fallback={fallback ? 'true' : undefined}
    />
  );
};

export default RippleDistortion;

