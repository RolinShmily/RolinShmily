import { useEffect, type RefObject } from "react";

interface SpotlightTiltOptions {
  /** Maximum tilt in degrees on each axis. */
  max?: number;
  enabled?: boolean;
}

/**
 * Writes `--rx` / `--ry` (rotateY / rotateX degrees) and `--mx` / `--my`
 * (spotlight position in %) on the referenced element while the pointer moves
 * over it. Consumed by CSS only, so no component re-renders. Disabled for
 * touch, reduced motion, or when `enabled` is false.
 */
export const useSpotlightTilt = (
  ref: RefObject<HTMLElement | null>,
  { max = 5, enabled = true }: SpotlightTiltOptions = {}
): void => {
  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return undefined;

    let raf = 0;
    let rx = 0;
    let ry = 0;
    let mx = 50;
    let my = 50;

    const write = () => {
      raf = 0;
      element.style.setProperty("--rx", rx.toFixed(2));
      element.style.setProperty("--ry", ry.toFixed(2));
      element.style.setProperty("--mx", `${mx.toFixed(1)}%`);
      element.style.setProperty("--my", `${my.toFixed(1)}%`);
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(write);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      rx = Math.max(-1, Math.min(1, nx)) * max;
      ry = Math.max(-1, Math.min(1, ny)) * -max;
      mx = ((nx + 1) / 2) * 100;
      my = ((ny + 1) / 2) * 100;
      schedule();
    };

    const onLeave = () => {
      rx = 0;
      ry = 0;
      mx = 50;
      my = 50;
      schedule();
    };

    element.addEventListener("pointermove", onMove, { passive: true });
    element.addEventListener("pointerleave", onLeave);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerleave", onLeave);
      element.style.removeProperty("--rx");
      element.style.removeProperty("--ry");
      element.style.removeProperty("--mx");
      element.style.removeProperty("--my");
    };
  }, [ref, max, enabled]);
};

export default useSpotlightTilt;
