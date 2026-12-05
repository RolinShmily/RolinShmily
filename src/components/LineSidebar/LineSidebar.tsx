import React, { useCallback, useEffect, useRef, type CSSProperties } from "react";
import "./LineSidebar.css";

type Falloff = "linear" | "smooth" | "sharp";

export interface LineSidebarItem {
  id: string;
  label: string;
  href: string;
  external?: boolean;
}

export interface LineSidebarProps {
  items: LineSidebarItem[];
  activeId?: string | null;
  onSelect: (item: LineSidebarItem) => void;
  accentColor?: string;
  textColor?: string;
  markerColor?: string;
  showIndex?: boolean;
  showMarker?: boolean;
  proximityRadius?: number;
  maxShift?: number;
  falloff?: Falloff;
  markerLength?: number;
  itemGap?: number;
  fontSize?: number;
  smoothing?: number;
  className?: string;
}

const FALLOFF_CURVES: Record<Falloff, (p: number) => number> = {
  linear: (p) => p,
  smooth: (p) => p * p * (3 - 2 * p),
  sharp: (p) => p * p * p,
};

/**
 * LineSidebar — adapted from React Bits (https://www.reactbits.dev/components/line-sidebar)
 * Copyright (c) 2026 David Haz — MIT + Commons Clause License Condition v1.0.
 * See THIRD_PARTY_NOTICES.md.
 *
 * Local modifications: real anchors instead of list labels, controlled active
 * state, right-rail alignment and reduced-motion opt-out.
 */
export const LineSidebar: React.FC<LineSidebarProps> = ({
  items,
  activeId = null,
  onSelect,
  accentColor = "#f4f4f5",
  textColor = "#6c6c78",
  markerColor = "#3f3f46",
  showIndex = true,
  showMarker = true,
  proximityRadius = 100,
  maxShift = 16,
  falloff = "smooth",
  markerLength = 42,
  itemGap = 14,
  fontSize = 0.78,
  smoothing = 110,
  className = "",
}) => {
  const listRef = useRef<HTMLUListElement | null>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const targetsRef = useRef<number[]>([]);
  const currentRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef(0);
  const smoothingRef = useRef(smoothing);

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => !item.external && item.id === activeId)
  );
  const activeRef = useRef(activeIndex);
  activeRef.current = activeIndex;
  smoothingRef.current = smoothing;

  const runFrame = useCallback((now: number) => {
    const dt = Math.min((now - lastRef.current) / 1000, 0.05);
    lastRef.current = now;
    const tau = Math.max(smoothingRef.current, 1) / 1000;
    const k = 1 - Math.exp(-dt / tau);

    let moving = false;
    const els = itemRefs.current;
    for (let i = 0; i < els.length; i += 1) {
      const el = els[i];
      if (!el) continue;
      const target = Math.max(targetsRef.current[i] || 0, activeRef.current === i ? 1 : 0);
      const cur = currentRef.current[i] || 0;
      const next = cur + (target - cur) * k;
      const settled = Math.abs(target - next) < 0.0015;
      const value = settled ? target : next;
      currentRef.current[i] = value;
      el.style.setProperty("--effect", value.toFixed(4));
      if (!settled) moving = true;
    }

    rafRef.current = moving ? requestAnimationFrame(runFrame) : null;
  }, []);

  const startLoop = useCallback(() => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    lastRef.current = performance.now();
    rafRef.current = requestAnimationFrame(runFrame);
  }, [runFrame]);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLUListElement>) => {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      const list = listRef.current;
      if (!list) return;
      const rect = list.getBoundingClientRect();
      const pointerY = event.clientY - rect.top;
      const ease = FALLOFF_CURVES[falloff] ?? FALLOFF_CURVES.smooth;
      const els = itemRefs.current;
      for (let i = 0; i < els.length; i += 1) {
        const el = els[i];
        if (!el) continue;
        const center = el.offsetTop + el.offsetHeight / 2;
        const distance = Math.abs(pointerY - center);
        targetsRef.current[i] = ease(Math.max(0, 1 - distance / proximityRadius));
      }
      startLoop();
    },
    [falloff, proximityRadius, startLoop]
  );

  const handlePointerLeave = useCallback(() => {
    targetsRef.current = targetsRef.current.map(() => 0);
    startLoop();
  }, [startLoop]);

  useEffect(() => {
    startLoop();
  }, [activeIndex, startLoop]);

  useEffect(
    () => () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    },
    []
  );

  return (
    <nav
      className={`line-sidebar${showMarker ? " line-sidebar--markers" : ""}${className ? ` ${className}` : ""}`}
      aria-label="Section navigation"
      style={
        {
          "--accent-color": accentColor,
          "--text-color": textColor,
          "--marker-color": markerColor,
          "--marker-length": `${markerLength}px`,
          "--max-shift": `${maxShift}px`,
          "--item-gap": `${itemGap}px`,
          "--font-size": `${fontSize}rem`,
          "--smoothing": `${smoothing}ms`,
        } as CSSProperties
      }
    >
      <ul
        ref={listRef}
        className="line-sidebar__list"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {items.map((item, index) => {
          const isActive = index === activeIndex && !item.external;
          return (
            <li
              key={item.id}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              className="line-sidebar__item"
              data-active={isActive ? "true" : undefined}
            >
              <a
                className="line-sidebar__link"
                href={item.href}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noopener noreferrer" : undefined}
                aria-current={isActive ? "location" : undefined}
                onClick={(event) => {
                  if (item.external) return;
                  event.preventDefault();
                  onSelect(item);
                }}
              >
                {showMarker && <span className="line-sidebar__marker" aria-hidden="true" />}
                <span className="line-sidebar__label">
                  {showIndex && <span className="line-sidebar__index">{String(index + 1).padStart(2, "0")}</span>}
                  <span className="line-sidebar__text">{item.label}</span>
                  {item.external && (
                    <span className="line-sidebar__ext" aria-hidden="true">
                      ↗
                    </span>
                  )}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default LineSidebar;
