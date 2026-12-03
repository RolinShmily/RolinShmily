import { useEffect } from "react";

export function useScrollReveal(routeKey?: string) {
  useEffect(() => {
    const timers: number[] = [];
    const observer = new IntersectionObserver(
      (entries) => {
        const intersecting = entries.filter((e) => e.isIntersecting);
        intersecting.forEach((entry, idx) => {
          const target = entry.target;
          const delay = idx * 80;
          const timer = window.setTimeout(() => {
            target.classList.add("visible");
          }, delay);
          timers.push(timer);
          observer.unobserve(target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );

    const elements = document.querySelectorAll(".reveal:not(.visible)");
    elements.forEach((el) => observer.observe(el));

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      observer.disconnect();
    };
  }, [routeKey]);
}
