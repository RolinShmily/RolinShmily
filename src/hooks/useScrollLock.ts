import { useEffect } from "react";

/**
 * Locks document scrolling while `locked` is true (gallery lightbox, modals).
 * The class is applied to <html> so the scroll-snap container itself is frozen.
 */
export const useScrollLock = (locked: boolean): void => {
  useEffect(() => {
    if (!locked) return undefined;
    const root = document.documentElement;
    root.classList.add("scroll-locked");
    return () => {
      root.classList.remove("scroll-locked");
    };
  }, [locked]);
};
