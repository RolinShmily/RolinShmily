import { useMediaQuery } from "./useMediaQuery";

/** Reactive counterpart of `prefersReducedMotion()` for components. */
export const useReducedMotion = (): boolean => useMediaQuery("(prefers-reduced-motion: reduce)");
