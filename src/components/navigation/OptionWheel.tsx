import React, { useRef, useState, useCallback, useEffect, type CSSProperties } from "react";

export interface OptionWheelEntry {
  id: string;
  label: string;
  external?: boolean;
}

export interface OptionWheelProps {
  items: OptionWheelEntry[];
  activeIndex?: number;
  onSelect?: (index: number, item: OptionWheelEntry) => void;
  textColor?: string;
  activeColor?: string;
  accentColor?: string;
  side?: "left" | "right";
  fontSize?: number;
  spacing?: number;
  curve?: number;
  tilt?: number;
  blur?: number;
  fade?: number;
  minOpacity?: number;
  smoothing?: number;
  inset?: number;
  draggable?: boolean;
  className?: string;
}

interface WheelConfig {
  count: number;
  items: OptionWheelEntry[];
  rowH: number;
  curve: number;
  tilt: number;
  blur: number;
  fade: number;
  minOpacity: number;
  side: "left" | "right";
  smoothing: number;
  draggable: boolean;
}

/**
 * OptionWheel — Zero-dependency curved arc navigation wheel ported from React Bits OptionWheel.
 *
 * Synchronizes smoothly with scroll-spy `activeIndex`, while supporting wheel spin,
 * pointer drag, click selection, and keyboard navigation along a curved arc.
 */
export const OptionWheel: React.FC<OptionWheelProps> = ({
  items,
  activeIndex = 0,
  onSelect,
  textColor = "#71717a",
  activeColor = "#f4f4f5",
  accentColor = "#f4f4f5",
  side = "left",
  fontSize = 0.88,
  spacing = 2.15,
  curve = 1.25,
  tilt = 8.5,
  blur = 0.85,
  fade = 0.2,
  minOpacity = 0.24,
  smoothing = 170,
  inset = 28,
  draggable = true,
  className = "",
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const posRef = useRef(activeIndex);
  const targetRef = useRef(activeIndex);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef(0);
  const cfgRef = useRef<WheelConfig>({} as WheelConfig);
  const onSelectRef = useRef(onSelect);
  const selectedRef = useRef(activeIndex);
  const wheelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRef = useRef<{ y: number; start: number; id: number } | null>(null);
  const dragMovedRef = useRef(false);
  const remPxRef = useRef(20.5);
  const [selectedIndex, setSelectedIndex] = useState(activeIndex);
  const [isDragging, setIsDragging] = useState(false);

  onSelectRef.current = onSelect;
  cfgRef.current = {
    count: items.length,
    items,
    rowH: Math.max(fontSize * spacing * remPxRef.current, 1),
    curve,
    tilt,
    blur,
    fade,
    minOpacity,
    side,
    smoothing,
    draggable,
  };

  const runFrame = useCallback((now: number) => {
    const dt = Math.min((now - lastRef.current) / 1000, 0.05);
    lastRef.current = now;
    const cfg = cfgRef.current;
    const tau = Math.max(cfg.smoothing, 1) / 1000;
    const k = 1 - Math.exp(-dt / tau);

    const target = targetRef.current;
    const cur = posRef.current;
    let next = cur + (target - cur) * k;
    const settled = Math.abs(target - next) < 0.001;
    if (settled) next = target;
    posRef.current = next;

    const els = itemRefs.current;
    const n = cfg.count;
    const mirror = cfg.side === "right" ? 1 : -1;
    const tiltRad = (cfg.tilt * Math.PI) / 180;
    const R = tiltRad > 0.0005 ? cfg.rowH / tiltRad : 0;

    for (let i = 0; i < n; i++) {
      const el = els[i];
      if (!el) continue;
      const d = i - next;
      const dist = Math.abs(d);
      let x = 0;
      let y = d * cfg.rowH;
      let rot = 0;
      if (R > 0) {
        const ang = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, d * tiltRad));
        y = R * Math.sin(ang);
        x = -mirror * R * (1 - Math.cos(ang)) * cfg.curve;
        rot = (mirror * ang * 180) / Math.PI;
      }
      el.style.transform = `translate(${x.toFixed(2)}px, calc(${y.toFixed(2)}px - 50%)) rotate(${rot.toFixed(3)}deg)`;
      el.style.opacity = String(Math.max(cfg.minOpacity, 1 - dist * cfg.fade));
      el.style.filter = cfg.blur > 0 ? `blur(${(Math.max(0, dist - 0.15) * cfg.blur).toFixed(2)}px)` : "none";
      el.style.setProperty("--ow-p", Math.max(0, 1 - Math.min(dist, 1)).toFixed(4));
    }

    rafRef.current = settled ? null : requestAnimationFrame(runFrame);
  }, []);

  const startLoop = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
    }
    lastRef.current = performance.now();
    rafRef.current = requestAnimationFrame(runFrame);
  }, [runFrame]);

  const getInternalBounds = (list: OptionWheelEntry[]) => {
    let min = -1;
    let max = -1;
    for (let i = 0; i < list.length; i++) {
      if (!list[i]?.external) {
        if (min === -1) min = i;
        max = i;
      }
    }
    return { min, max };
  };

  const clampInternalIndex = (list: OptionWheelEntry[], raw: number): number => {
    const { min, max } = getInternalBounds(list);
    if (min === -1) return 0;
    const rounded = Math.min(Math.max(Math.round(raw), min), max);
    if (!list[rounded]?.external) return rounded;
    // Fallback if internal entries are non-contiguous: pick nearest internal index.
    let best = min;
    let bestDist = Infinity;
    for (let i = 0; i < list.length; i++) {
      if (list[i]?.external) continue;
      const dist = Math.abs(i - raw);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  };

  const applyTarget = useCallback(
    (value: number, snap: boolean, notify: boolean) => {
      const cfg = cfgRef.current;
      if (!cfg.count) return;
      // Wheel scroll, drag, and arrow keys only traverse internal page sections;
      // external links (e.g. Blog / Source) remain visible on the arc for
      // explicit clicks without ever being scrolled into or auto-opened.
      const { min, max } = getInternalBounds(cfg.items);
      if (min === -1) return;
      let v = Math.min(Math.max(value, min), max);
      const idx = clampInternalIndex(cfg.items, v);
      if (snap) v = idx;
      targetRef.current = v;
      const changed = idx !== selectedRef.current;
      if (changed) {
        selectedRef.current = idx;
        setSelectedIndex(idx);
      }
      if (notify) {
        const item = cfg.items[idx];
        if (item && !item.external) onSelectRef.current?.(idx, item);
      }
      startLoop();
    },
    [startLoop]
  );

  // Sync smoothly whenever scroll-spy updates activeIndex (without emitting onSelect)
  useEffect(() => {
    if (dragRef.current) return;
    if (activeIndex >= 0 && activeIndex < items.length) {
      selectedRef.current = activeIndex;
      setSelectedIndex(activeIndex);
      targetRef.current = activeIndex;
      startLoop();
    }
  }, [activeIndex, items.length, startLoop]);

  // Wheel scrolling over the wheel rail navigates cleanly between entries
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const cfg = cfgRef.current;
      const { min, max } = getInternalBounds(cfg.items);
      if (min === -1) return;
      const delta = e.deltaMode === 1 ? e.deltaY * 24 : e.deltaY;
      const step = Math.max(-1, Math.min(1, delta / cfg.rowH));
      const next = Math.min(Math.max(targetRef.current + step, min), max);
      // Ignore overscroll past the first/last internal section so wheeling down
      // at Contact does not re-trigger scroll jumps or reach external links.
      if (Math.abs(next - targetRef.current) < 0.0001) return;
      applyTarget(next, false, false);
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
      wheelTimerRef.current = setTimeout(() => applyTarget(targetRef.current, true, true), 150);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    };
  }, [applyTarget]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!cfgRef.current.draggable) return;
    dragRef.current = { y: e.clientY, start: targetRef.current, id: e.pointerId };
    dragMovedRef.current = false;
    setIsDragging(true);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dy = e.clientY - drag.y;
      if (!dragMovedRef.current && Math.abs(dy) > 4) {
        dragMovedRef.current = true;
        try {
          rootRef.current?.setPointerCapture(drag.id);
        } catch {
          // ignore
        }
      }
      if (dragMovedRef.current) {
        applyTarget(drag.start - dy / cfgRef.current.rowH, false, false);
      }
    },
    [applyTarget]
  );

  const handlePointerEnd = useCallback(() => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setIsDragging(false);
    if (dragMovedRef.current) {
      applyTarget(targetRef.current, true, true);
    }
  }, [applyTarget]);

  const handleItemClick = useCallback(
    (index: number) => {
      if (dragMovedRef.current) return;
      const item = cfgRef.current.items[index];
      if (!item) return;
      if (item.external) {
        onSelectRef.current?.(index, item);
        return;
      }
      applyTarget(index, true, true);
    },
    [applyTarget]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      let delta: number | null = null;
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") delta = -1;
      else if (e.key === "ArrowDown" || e.key === "ArrowRight") delta = 1;
      if (delta == null) return;
      e.preventDefault();
      const cfg = cfgRef.current;
      const cur = clampInternalIndex(cfg.items, targetRef.current);
      let next = cur + delta;
      while (next >= 0 && next < cfg.count && cfg.items[next]?.external) {
        next += delta;
      }
      if (next >= 0 && next < cfg.count && !cfg.items[next]?.external) {
        applyTarget(next, true, true);
      }
    },
    [applyTarget]
  );

  // Measure root font-size outside render so React renders stay pure.
  useEffect(() => {
    const syncRootRem = () => {
      const next = parseFloat(getComputedStyle(document.documentElement).fontSize) || 20.5;
      if (next !== remPxRef.current) {
        remPxRef.current = next;
        cfgRef.current.rowH = Math.max(fontSize * spacing * next, 1);
        startLoop();
      }
    };
    syncRootRem();
    window.addEventListener("resize", syncRootRem, { passive: true });
    return () => window.removeEventListener("resize", syncRootRem);
  }, [fontSize, spacing, startLoop]);

  useEffect(() => {
    startLoop();
  }, [items, fontSize, spacing, curve, tilt, blur, fade, minOpacity, side, smoothing, startLoop]);

  useEffect(
    () => () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    },
    []
  );

  return (
    <nav
      ref={rootRef}
      role="listbox"
      tabIndex={0}
      aria-label="Section navigation wheel"
      className={`option-wheel${side === "right" ? " option-wheel--right" : ""}${isDragging ? " option-wheel--dragging" : ""}${className ? ` ${className}` : ""}`}
      style={
        {
          "--ow-text-color": textColor,
          "--ow-active-color": activeColor,
          "--ow-accent-color": accentColor,
          "--ow-font-size": `${fontSize}rem`,
          "--ow-inset": `${inset}px`,
        } as CSSProperties
      }
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
    >
      <span className="option-wheel__indicator" aria-hidden="true" />
      {items.map((item, index) => (
        <button
          key={item.id}
          type="button"
          ref={(el) => {
            itemRefs.current[index] = el;
          }}
          role="option"
          aria-selected={selectedIndex === index}
          className={`option-wheel__item${selectedIndex === index ? " option-wheel__item--selected" : ""}${item.external ? " option-wheel__item--external" : ""}`}
          onClick={() => handleItemClick(index)}
        >
          <span className="option-wheel__label">{item.label}</span>
          {item.external && (
            <svg className="option-wheel__ext" width="11" height="11" strokeWidth="2.2" aria-hidden="true">
              <use href="#icon-arrow-out" />
            </svg>
          )}
        </button>
      ))}
    </nav>
  );
};

export default OptionWheel;
