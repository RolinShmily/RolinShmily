import { useEffect } from "react";

const MAX_STAGGER = 8;
const STAGGER_MS = 70;

/**
 * Adds `.visible` to `.reveal` elements once they enter the viewport. The
 * stagger is expressed as a `--reveal-delay` custom property so the transition
 * itself can be entirely CSS-driven (AnimatedContent-style float-up).
 */
export function useScrollReveal(routeKey?: string) {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const intersecting = entries.filter((entry) => entry.isIntersecting);
        intersecting.forEach((entry, index) => {
          const target = entry.target as HTMLElement;
          const explicit = target.dataset.revealDelay;
          const delay = explicit ? Number(explicit) : Math.min(index, MAX_STAGGER) * STAGGER_MS;
          target.style.setProperty("--reveal-delay", `${Number.isFinite(delay) ? delay : 0}ms`);
          target.classList.add("visible");
          observer.unobserve(target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );

    const elements = document.querySelectorAll(".reveal:not(.visible)");
    elements.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, [routeKey]);
}
