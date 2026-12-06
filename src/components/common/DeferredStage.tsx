import React, { useEffect, useRef, useState } from "react";

interface DeferredStageProps {
  children: React.ReactNode;
  /** How far ahead of the viewport the children mount. */
  rootMargin?: string;
  ariaHidden?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Mounts heavy children (WebGL canvases, lazy chunks) only once the placeholder
 * gets close to the viewport. Once mounted the stage stays alive so scrolling
 * back up never re-creates a WebGL context.
 */
export const DeferredStage: React.FC<DeferredStageProps> = ({
  children,
  rootMargin = "120% 0px",
  ariaHidden,
  className,
  style,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || active) return;
    if (typeof IntersectionObserver === "undefined") {
      setActive(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setActive(true);
        observer.disconnect();
      },
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [active, rootMargin]);

  return (
    <div ref={ref} className={className} style={style} aria-hidden={ariaHidden}>
      {active ? children : null}
    </div>
  );
};
