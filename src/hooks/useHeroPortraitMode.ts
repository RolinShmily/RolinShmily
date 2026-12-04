import { useMediaQuery } from "./useMediaQuery";
import { useReducedMotion } from "./useReducedMotion";

export type HeroPortraitMode = "expand" | "inline" | "static";

/**
 * Decides how the hero portrait is rendered:
 * - `expand` — fixed stage that grows to full bleed while scrolling into About (desktop).
 * - `inline` — portrait block inside the hero section plus anchor blooms (mobile).
 * - `static` — no scroll-driven motion (prefers-reduced-motion).
 */
export const useHeroPortraitMode = (): HeroPortraitMode => {
  const reducedMotion = useReducedMotion();
  const wide = useMediaQuery("(min-width: 900px)");
  if (reducedMotion) return "static";
  return wide ? "expand" : "inline";
};
