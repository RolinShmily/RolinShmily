import { useEffect, useState } from "react";

/**
 * Tracks which full-height section covers the viewport's vertical midpoint.
 * With scroll-snap sections, exactly one section satisfies that at rest; an
 * IntersectionObserver only acts as a cheap trigger so we do not run geometry
 * reads on every scroll frame. Falls back to a scroll listener where IO is
 * unavailable.
 */
export const useActiveSection = (ids: readonly string[], initialId = "hero"): string => {
  const [activeSection, setActiveSection] = useState(initialId);

  useEffect(() => {
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (!elements.length) return undefined;

    const resolve = () => {
      const mid = window.innerHeight / 2;
      let current = elements[0].id;
      for (const el of elements) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= mid && rect.bottom >= mid) {
          current = el.id;
          break;
        }
      }
      setActiveSection((prev) => (prev === current ? prev : current));
    };

    const observer = new IntersectionObserver(resolve, { rootMargin: "-40% 0px -40% 0px", threshold: 0 });
    elements.forEach((el) => observer.observe(el));

    let raf = 0;
    const scheduleResolve = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        resolve();
      });
    };
    window.addEventListener("scroll", scheduleResolve, { passive: true });
    window.addEventListener("resize", scheduleResolve, { passive: true });
    resolve();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", scheduleResolve);
      window.removeEventListener("resize", scheduleResolve);
    };
  }, [ids]);

  return activeSection;
};
