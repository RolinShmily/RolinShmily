import React, { useEffect } from "react";

const clamp01 = (value: number): number => (value < 0 ? 0 : value > 1 ? 1 : value);

/**
 * Continuous-scroll driver for cross-section continuity.
 *
 * Writes only CSS custom properties (no React state):
 *  - `#hero`  → `--hero-out`  (0 at rest, 1 once the hero has scrolled past)
 *  - `#about` → `--about-in`  (0 while entering, 1 when pinned at the top)
 *
 * One passive scroll listener, one rAF, and it stops as soon as the eased
 * values settle. Reduced motion disables it entirely.
 *
 * (The works progress now feeds the carousel directly through `progressSource`
 * and the WakeSlider foot, so no `--works-p` var is written here.)
 */
export const ScrollFX: React.FC = () => {
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const hero = document.getElementById("hero");
    const about = document.getElementById("about");

    const target = { hero: 0, about: 0 };
    const shown = { hero: 0, about: 0 };

    let raf = 0;
    let running = false;
    let lastTime = 0;

    const read = () => {
      const vh = window.innerHeight;
      const y = window.scrollY;

      if (hero) {
        target.hero = clamp01(y / Math.max(1, hero.offsetHeight));
      }
      if (about) {
        const rect = about.getBoundingClientRect();
        target.about = clamp01((vh - rect.top) / Math.max(1, vh));
      }
    };

    const write = () => {
      hero?.style.setProperty("--hero-out", shown.hero.toFixed(4));
      about?.style.setProperty("--about-in", shown.about.toFixed(4));
    };

    const tick = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = now;
      const k = 1 - Math.exp(-dt / 0.1);

      shown.hero += (target.hero - shown.hero) * k;
      shown.about += (target.about - shown.about) * k;

      write();

      const settled =
        Math.abs(target.hero - shown.hero) < 0.0005 &&
        Math.abs(target.about - shown.about) < 0.0005;

      if (settled) {
        shown.hero = target.hero;
        shown.about = target.about;
        write();
        running = false;
        raf = 0;
        lastTime = 0;
        return;
      }

      raf = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (running) return;
      running = true;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      read();
      kick();
    };

    const onResize = () => {
      read();
      kick();
    };

    read();
    shown.hero = target.hero;
    shown.about = target.about;
    write();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      hero?.style.removeProperty("--hero-out");
      about?.style.removeProperty("--about-in");
    };
  }, []);

  return null;
};

export default ScrollFX;
