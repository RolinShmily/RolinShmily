/**
 * Programmatic section navigation for the snap-scrolled single-page layout.
 *
 * While a smooth programmatic scroll is in flight we temporarily relax
 * `scroll-snap-type` so the browser does not fight the animation, then restore
 * it once the scroll settles.
 */
import { prefersReducedMotion } from "./motion";

const SECTION_ALIASES: Record<string, string> = {
  moments: "about",
  gallery: "about",
};

const SNAP_LOCK_MS = 900;

let snapLockTimer = 0;

export const resolveSectionId = (id: string): string => SECTION_ALIASES[id] ?? id;

const scrollBehavior = (): ScrollBehavior => (prefersReducedMotion() ? "auto" : "smooth");

export const scrollToSection = (id: string): void => {
  const targetId = resolveSectionId(id);
  if (targetId === "hero") {
    scrollToSectionTop();
    return;
  }
  const target = document.getElementById(targetId);
  if (!target) return;

  const root = document.documentElement;
  root.classList.add("snap-scroll-lock");
  window.clearTimeout(snapLockTimer);
  snapLockTimer = window.setTimeout(() => root.classList.remove("snap-scroll-lock"), SNAP_LOCK_MS);

  target.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
};

export const scrollToSectionTop = (): void => {
  const root = document.documentElement;
  root.classList.add("snap-scroll-lock");
  window.clearTimeout(snapLockTimer);
  snapLockTimer = window.setTimeout(() => root.classList.remove("snap-scroll-lock"), SNAP_LOCK_MS);
  window.scrollTo({ top: 0, behavior: scrollBehavior() });
};
