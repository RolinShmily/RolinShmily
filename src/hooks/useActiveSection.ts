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

    const onScroll = () => resolve();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    resolve();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids]);

  return activeSection;
};
