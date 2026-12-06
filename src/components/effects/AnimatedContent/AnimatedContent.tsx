/**
 * AnimatedContent — dependency-free CSS/IntersectionObserver port inspired by
 * React Bits AnimatedContent (https://www.reactbits.dev/animations/animated-content).
 *
 * Observes an untransformed outer host so translate/scale transitions never
 * feedback-loop into IntersectionObserver thresholds. Supports viewport replay
 * with hysteresis: enters at `threshold` and only resets once completely
 * outside the viewport (`!isIntersecting`).
 */
import React, { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./AnimatedContent.css";

export interface AnimatedContentProps {
  children: ReactNode;
  /** Travel distance in px before settling at rest (default 28). */
  distance?: number;
  direction?: "vertical" | "horizontal";
  reverse?: boolean;
  /** Entrance transition duration in seconds (default 0.72). */
  duration?: number;
  /** CSS easing function (default React Bits-style expo out). */
  ease?: string;
  initialOpacity?: number;
  animateOpacity?: boolean;
  scale?: number;
  /** Optional starting blur in px (default 0). */
  blur?: number;
  /** Visibility ratio needed to trigger entrance (default 0.1). */
  threshold?: number;
  /** Entrance delay in ms (default 0). */
  delay?: number;
  /** Reset once completely offscreen and replay on next entrance (default true). */
  replay?: boolean;
  className?: string;
  style?: CSSProperties;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const AnimatedContent: React.FC<AnimatedContentProps> = ({
  children,
  distance = 28,
  direction = "vertical",
  reverse = false,
  duration = 0.72,
  ease = "cubic-bezier(0.16, 1, 0.3, 1)",
  initialOpacity = 0,
  animateOpacity = true,
  scale = 1,
  blur = 0,
  threshold = 0.1,
  delay = 0,
  replay = true,
  className = "",
  style,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq?.matches) {
      setReduced(true);
      setShown(true);
      return undefined;
    }

    const host = hostRef.current;
    if (!host) return undefined;

    const enterAt = clamp(threshold, 0.01, 0.9);
    const thresholds = enterAt > 0.01 ? [0, enterAt] : [0];

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          const tall = entry.boundingClientRect.height > window.innerHeight * 0.85;
          if (entry.intersectionRatio >= enterAt || tall) {
            setShown(true);
            if (!replay) observer.disconnect();
          }
        } else if (replay) {
          setShown(false);
        }
      },
      { threshold: thresholds }
    );

    observer.observe(host);
    return () => observer.disconnect();
  }, [threshold, replay]);

  const offset = (reverse ? -1 : 1) * distance;
  const hiddenTransform =
    direction === "horizontal"
      ? `translate3d(${offset}px, 0, 0) scale(${scale})`
      : `translate3d(0, ${offset}px, 0) scale(${scale})`;

  const innerStyle: CSSProperties = reduced
    ? {}
    : shown
      ? {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
          filter: blur > 0 ? "blur(0px)" : undefined,
          transition: [
            `transform ${duration}s ${ease} ${delay}ms`,
            animateOpacity ? `opacity ${duration}s ease ${delay}ms` : "",
            blur > 0 ? `filter ${duration}s ease ${delay}ms` : "",
          ]
            .filter(Boolean)
            .join(", "),
        }
      : {
          opacity: animateOpacity ? initialOpacity : 1,
          transform: hiddenTransform,
          filter: blur > 0 ? `blur(${blur}px)` : undefined,
          transition: "none",
        };

  return (
    <div ref={hostRef} className={`animated-content${className ? ` ${className}` : ""}`} style={style}>
      <div className={`animated-content__inner${shown ? " is-shown" : ""}`} style={innerStyle}>
        {children}
      </div>
    </div>
  );
};

export default AnimatedContent;
