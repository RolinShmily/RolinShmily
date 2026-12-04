/**
 * ScrollReveal — adapted from React Bits (https://www.reactbits.dev/text-animations/scroll-reveal)
 * Copyright (c) 2026 David Haz — MIT + Commons Clause License Condition v1.0.
 * See THIRD_PARTY_NOTICES.md.
 *
 * Text gently unblurs and reveals on scroll.
 *
 * Local modification: the upstream relies on GSAP + ScrollTrigger (scrub mode).
 * This is a dependency-free IntersectionObserver rewrite that keeps the same
 * authoring surface (`mode`, `splitBy`, `effect`, `enableBlur`, `stagger`,
 * `duration`, `highlightColor`, ...) but plays word-level reveals once when the
 * block scrolls into view ("enter" mode), using CSS transitions per piece.
 */
import React, { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import "./ScrollReveal.css";

export type ScrollRevealMode = "enter";
export type ScrollRevealSplit = "words" | "chars" | "lines";
export type ScrollRevealEffect = "fade" | "rise" | "flip" | "scale";

export interface ScrollRevealProps {
  children: ReactNode;
  /** Accent each word lights up to while being revealed. */
  highlightColor?: string;
  /** 'enter' plays once when the text scrolls into view. */
  mode?: ScrollRevealMode;
  splitBy?: ScrollRevealSplit;
  effect?: ScrollRevealEffect;
  /** Seconds between pieces in enter mode. */
  stagger?: number;
  duration?: number;
  /** Enable the blur-out-of-focus start. */
  enableBlur?: boolean;
  blurStrength?: number;
  baseOpacity?: number;
  baseRotation?: number;
  baseOffset?: number;
  containerClassName?: string;
  textClassName?: string;
  className?: string;
  style?: CSSProperties;
}

interface TextPiece {
  kind: "text";
  text: string;
  isSpace: boolean;
  keyIndex: number;
}

interface NodePiece {
  kind: "node";
  node: ReactNode;
  keyIndex: number;
}

type Piece = TextPiece | NodePiece;

const splitIntoWords = (text: string, keyStart = 0): { words: TextPiece[]; next: number } => {
  const words: TextPiece[] = [];
  let key = keyStart;
  text
    .split(/(\s+)/)
    .filter(Boolean)
    .forEach((raw) => {
      words.push({
        kind: "text",
        text: raw,
        isSpace: raw.trim() === "",
        keyIndex: key++,
      });
    });
  return { words, next: key };
};

/**
 * Recursively turn ReactNode children into reveal pieces: string / number
 * leaves are split into word pieces, element children (e.g. inline links) are
 * kept whole so their internals are never torn apart mid-reveal.
 */
function flattenPieces(children: ReactNode, splitWords = true, keyBase = 0): Piece[] {
  const out: Piece[] = [];
  React.Children.toArray(children).forEach((child) => {
    if (typeof child === "string" || typeof child === "number") {
      const text = String(child);
      if (!splitWords) {
        out.push({ kind: "text", text, isSpace: false, keyIndex: keyBase++ });
        return;
      }
      const { words, next } = splitIntoWords(text, keyBase);
      out.push(...words);
      keyBase = next;
    } else if (React.isValidElement(child)) {
      // A leaf element (like <AboutLink>) is one reveal piece. Recurse is
      // skipped on purpose — tags like <svg> would be split if we descended.
      out.push({ kind: "node", node: child, keyIndex: keyBase++ });
    }
  });
  return out;
}

const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";

/**
 * Zero-dependency ScrollReveal.
 *
 * A string child is split into words (chars / lines supported too). When the
 * block enters the viewport (IntersectionObserver, 8% margin), each piece
 * transitions from transparent + blurred + (optional) tilted/offset below its
 * resting baseline to fully visible, staggered by `stagger` seconds.
 *
 * Reduced motion reveals everything immediately without transitions.
 */
const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  highlightColor = "",
  splitBy = "words",
  effect = "fade",
  stagger = 0.05,
  duration = 0.8,
  enableBlur = true,
  blurStrength = 4,
  baseOpacity = 0.1,
  baseRotation = 3,
  baseOffset = 0,
  textClassName = "",
  className = "",
  style,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  const isString = typeof children === "string";

  const pieces = useMemo<Piece[]>(() => {
    if (isString) {
      const text = children;
      if (splitBy === "chars") {
        return [...text].map((c, i) => ({
          kind: "text",
          text: c,
          isSpace: c === " ",
          keyIndex: i,
        }));
      }
      if (splitBy === "lines") {
        return text.split(/\n/).map((line, i) => ({
          kind: "text",
          text: line,
          isSpace: !line.trim(),
          keyIndex: i,
        }));
      }
      return splitIntoWords(text).words;
    }
    // Mixed children — links stay atomic.
    return flattenPieces(children);
  }, [children, splitBy, isString]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !pieces.length) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(root);
    return () => io.disconnect();
  }, [pieces.length]);

  const pieceStyle = (index: number): CSSProperties => {
    const delay = index * stagger;
    const transition =
      `opacity ${duration}s ease ${delay.toFixed(3)}s, ` +
      `filter ${duration}s ease ${delay.toFixed(3)}s, ` +
      `transform ${duration}s ${EASE_OUT} ${delay.toFixed(3)}s, ` +
      `color ${duration}s ease ${delay.toFixed(3)}s`;

    let transform: string;
    switch (effect) {
      case "rise":
        transform = `translateY(${2.2 + baseOffset}px) rotate(${baseRotation}deg)`;
        break;
      case "flip":
        transform = `perspective(400px) rotateX(${42 + baseRotation}deg) translateY(${baseOffset}px)`;
        break;
      case "scale":
        transform = `scale(${0.78}) translateY(${baseOffset}px)`;
        break;
      default:
        transform = baseOffset ? `translateY(${baseOffset}px)` : "translateY(0px)";
        break;
    }

    if (shown) {
      return {
        opacity: 1,
        filter: "blur(0px)",
        transform: "translateY(0) rotate(0deg) scale(1)",
        transition,
      };
    }
    return {
      opacity: baseOpacity,
      filter: enableBlur ? `blur(${blurStrength}px)` : undefined,
      transform,
      transformOrigin: "50% 70%",
      transition,
    };
  };

  const space = (piece: TextPiece) => (
    <Fragment key={piece.keyIndex}>
      {" "}
      <span className="sr-reveal__space" aria-hidden="true" />
    </Fragment>
  );

  const wordPiece = (piece: TextPiece, index: number) => (
    <span
      key={piece.keyIndex}
      className={`sr-reveal__piece${shown ? " is-in" : ""}`}
      style={{
        ...pieceStyle(index),
        ...(highlightColor ? ({ "--sr-highlight": highlightColor } as CSSProperties) : {}),
      }}
      aria-hidden={isString}
    >
      {piece.text}
    </span>
  );

  const nodePiece = (piece: NodePiece, index: number) => (
    <span
      key={piece.keyIndex}
      className={`sr-reveal__piece sr-reveal__piece--node${shown ? " is-in" : ""}`}
      style={{
        ...pieceStyle(index),
        ...(highlightColor ? ({ "--sr-highlight": highlightColor } as CSSProperties) : {}),
      }}
    >
      {piece.node}
    </span>
  );

  /**
   * The piece index (not keyIndex) drives stagger delays. keyIndex is global
   * across the whole flattened run so React keys stay unique; the reveal order
   * is positional within the paragraph, which is what stagger expects.
   */
  let renderIndex = 0;
  const content = (
    <span className={`sr-reveal__inner${textClassName ? ` ${textClassName}` : ""}`}>
      {pieces.map((pieceItem) => {
        if (pieceItem.kind === "node") return nodePiece(pieceItem, renderIndex++);
        if (pieceItem.isSpace) return space(pieceItem);
        return wordPiece(pieceItem, renderIndex++);
      })}
    </span>
  );

  return (
    <div
      ref={rootRef}
      className={`sr-reveal${className ? ` ${className}` : ""}`}
      data-shown={shown || undefined}
      data-split={splitBy}
      data-effect={effect}
      style={style}
      aria-label={isString ? children : undefined}
    >
      {content}
    </div>
  );
};

export default ScrollReveal;