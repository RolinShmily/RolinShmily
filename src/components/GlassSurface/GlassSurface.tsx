/**
 * GlassSurface — adapted from React Bits (https://www.reactbits.dev/components/glass-surface)
 * Copyright (c) 2026 David Haz — MIT + Commons Clause License Condition v1.0.
 * See THIRD_PARTY_NOTICES.md.
 *
 * Apple-style liquid glass that bends what is behind it, in a rounded panel.
 *
 * Local modifications: dependency-free port. The displacement map is derived
 * from a rounded-rect distance field drawn on a tiny canvas and applied via an
 * SVG filter through `backdrop-filter: url(#...)` (real chromium refraction).
 * Engines without `backdrop-filter: url()` support fall back to a frosted
 * blur — the translucent base + inner rim still read as glass. No extra WebGL
 * contexts are created. `shape` (arbitrary PNG outline) is dropped.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import "./GlassSurface.css";

export interface GlassSurfaceProps {
  children?: ReactNode;
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  /** Frosted tint over the glass, 0–1. */
  backgroundOpacity?: number;
  /** Saturation of what is seen through the glass. */
  saturation?: number;
  /** Frosted fallback blur, px. */
  blur?: number;
  /** How strongly the edge bends (negative pulls in, positive pushes out). */
  displacement?: number;
  redOffset?: number;
  greenOffset?: number;
  blueOffset?: number;
  href?: string;
  target?: string;
  rel?: string;
  title?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
  role?: string;
  tabIndex?: number;
  ariaLabel?: string;
  ariaHaspopup?: boolean | "true" | "false" | "dialog" | "menu" | "listbox";
  className?: string;
  style?: CSSProperties;
}

interface MapImage {
  data: string;
  width: number;
  height: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const SCALE = 0.22;

/**
 * Signed distance to a rounded rectangle (negative inside, positive outside),
 * computed for the whole map grid in one pass.
 */
const roundedRectField = (w: number, h: number, radius: number): Float32Array => {
  const r = Math.min(radius, w / 2, h / 2);
  const hw = w / 2 - r;
  const hh = h / 2 - r;
  const field = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const qx = Math.abs(x + 0.5 - w / 2) - hw;
      const qy = Math.abs(y + 0.5 - h / 2) - hh;
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      field[y * w + x] = Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
    }
  }
  return field;
};

/** Build the liquid displacement map for a rounded rect (data URL). */
const buildMap = (width: number, height: number, radius: number): MapImage | null => {
  if (width < 2 || height < 2) return null;
  const w = Math.max(2, Math.round(width * SCALE));
  const h = Math.max(2, Math.round(height * SCALE));
  const r = radius * SCALE;
  const field = roundedRectField(w, h, r);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const soft = Math.max(1.5, r * 0.28); // bend-zone half-width in map px

  const bend = 14; // max angular shift stored in the map (0–255 around 128)

  for (let i = 0; i < w * h; i++) {
    const x = i % w;
    const y = (i / w) | 0;
    const d = field[i];
    const settle = clamp(0.5 - d / soft, 0, 1); // 0 at edge, 1 inside
    const edge = 1 - settle;
    const xL = field[y * w + Math.max(0, x - 1)];
    const xR = field[y * w + Math.min(w - 1, x + 1)];
    const yU = field[Math.max(0, y - 1) * w + x];
    const yD = field[Math.min(h - 1, y + 1) * w + x];
    // Gradient runs inward (toward the calm region) at the outline.
    const ddx = xL - xR;
    const ddy = yU - yD;

    data[i * 4] = Math.round(128 + clamp(ddx * bend, -127, 127));
    data[i * 4 + 1] = Math.round(128 + clamp(ddy * bend, -127, 127));
    data[i * 4 + 2] = Math.round(128 + edge * 110);
    data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return { data: canvas.toDataURL(), width: w, height: h };
};

const scaleOf = (value?: number) => Math.max(-2000, Math.min(2000, Math.round(value ?? 0)));

/**
 * Liquid glass panel (anchor when `href` given, otherwise a div). The backdrop
 * displacement filter is wired through an inline SVG; if the browser ignores
 * `backdrop-filter: url(...)` the panel still renders as a translucent glass
 * plate because the base background + inner highlights are pure CSS.
 */
export const GlassSurface: React.FC<GlassSurfaceProps> = ({
  children,
  width,
  height,
  borderRadius = 20,
  backgroundOpacity = 0,
  saturation = 1,
  blur = 14,
  redOffset = 0,
  greenOffset = 10,
  blueOffset = 20,
  href,
  target,
  rel,
  title,
  onClick,
  onKeyDown,
  role,
  tabIndex,
  ariaLabel,
  ariaHaspopup,
  className = "",
  style,
}) => {
  const id = useMemo(() => `gs-${Math.random().toString(36).slice(2, 9)}`, []);
  const filterId = `glass-filter-${id}`;
  const hostRef = useRef<HTMLElement | null>(null);
  const attachHostRef = useCallback((node: HTMLElement | null) => {
    hostRef.current = node;
  }, []);
  const [map, setMap] = useState<MapImage | null>(null);

  useEffect(() => {
    const node = hostRef.current;
    if (!node) return undefined;
    let current = { w: 0, h: 0, r: borderRadius };
    const measure = () => {
      const rect = node.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w === current.w && h === current.h && current.r === borderRadius) return;
      current = { w, h, r: borderRadius };
      setMap(buildMap(w, h, borderRadius));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, [borderRadius]);

  const glassStyle: CSSProperties = {
    position: "relative",
    width,
    height,
    borderRadius,
    overflow: "hidden",
    ...(map
      ? {
          background: `rgba(16, 16, 24, ${0.06 + backgroundOpacity * 0.5})`,
          WebkitBackdropFilter: `url(#${filterId}) saturate(${saturation})`,
          backdropFilter: `url(#${filterId}) saturate(${saturation})`,
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.32), " +
            "inset -1px -1px 2px rgba(255,255,255,0.06), " +
            "inset 0 0 0 1px rgba(255,255,255,0.05), " +
            "0 20px 44px -20px rgba(0,0,0,0.85)",
        }
      : {
          background: `rgba(18, 18, 26, ${0.34 + backgroundOpacity * 0.4})`,
          WebkitBackdropFilter: `blur(${blur}px) saturate(${saturation * 1.3})`,
          backdropFilter: `blur(${blur}px) saturate(${saturation * 1.3})`,
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.28), " +
            "inset 0 0 0 1px rgba(255,255,255,0.06), " +
            "0 18px 40px -18px rgba(0,0,0,0.8)",
        }),
    ...style,
  };

  const content = (
    <React.Fragment>
      <svg className="glass-surface__filter" aria-hidden="true">
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB" x="-25%" y="-25%" width="150%" height="150%">
            {map && (
              <feImage
                x="0"
                y="0"
                width={map.width}
                height={map.height}
                preserveAspectRatio="none"
                result="map"
                href={map.data}
              />
            )}
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={scaleOf(redOffset)}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dispR"
            />
            <feColorMatrix
              in="dispR"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="red"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={scaleOf(greenOffset)}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dispG"
            />
            <feColorMatrix
              in="dispG"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="green"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={scaleOf(blueOffset)}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dispB"
            />
            <feColorMatrix
              in="dispB"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="blue"
            />
            <feBlend in="red" in2="green" mode="screen" result="rg" />
            <feBlend in="rg" in2="blue" mode="screen" result="output" />
            <feGaussianBlur in="output" stdDeviation="0.4" />
          </filter>
        </defs>
      </svg>
      <span className="glass-surface__rim" aria-hidden="true" />
      <span className="glass-surface__sheen" aria-hidden="true" />
      <span className="glass-surface__content">{children}</span>
    </React.Fragment>
  );

  const cls = `glass-surface${className ? ` ${className}` : ""}`;
  const attachProps: Record<string, unknown> = {
    title,
    onClick,
    onKeyDown,
    role,
    tabIndex,
    ...(ariaLabel ? { "aria-label": ariaLabel } : {}),
    ...(ariaHaspopup !== undefined ? { "aria-haspopup": String(ariaHaspopup) } : {}),
  };

  if (href) {
    return (
      <a href={href} target={target} rel={rel} className={cls} ref={attachHostRef} style={glassStyle} {...attachProps}>
        {content}
      </a>
    );
  }
  return (
    <div ref={attachHostRef} className={cls} style={glassStyle} {...attachProps}>
      {content}
    </div>
  );
};

export default GlassSurface;