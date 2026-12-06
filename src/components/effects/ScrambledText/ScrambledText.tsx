/**
 * ScrambledText — adapted from React Bits (https://www.reactbits.dev/text-animations/scrambled-text)
 * Copyright (c) 2026 David Haz — MIT + Commons Clause License Condition v1.0.
 * See THIRD_PARTY_NOTICES.md.
 *
 * Local modification: the original relies on GSAP + SplitText + ScrambleTextPlugin.
 * This version is a dependency-free rewrite that keeps the public prop surface and
 * the character-level scramble / pointer-radius / click shockwave behaviour, driven
 * by a single requestAnimationFrame loop.
 */
import React, { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./ScrambledText.css";

export type ScrambleEffect = "scramble" | "lift" | "blur" | "magnify";

export interface ScrambledTextProps {
  radius?: number;
  duration?: number;
  speed?: number;
  scrambleChars?: string;
  scrambleColor?: string;
  effect?: ScrambleEffect;
  strength?: number;
  trail?: number;
  clickBurst?: boolean;
  intro?: boolean;
  /** Reset and replay intro scramble whenever the element leaves and re-enters the viewport. */
  replayOnEnter?: boolean;
  fontFamily?: string;
  color?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

interface CharPoint {
  x: number;
  y: number;
  energy: number;
  dx: number;
  dy: number;
  shown: boolean;
}

interface Wave {
  x: number;
  y: number;
  age: number;
  r: number;
  fade: number;
  reach: number;
  life: number;
  hit: Uint8Array;
}

interface Tween {
  start: number;
  duration: number;
  reveal: number;
  lastGlyph: number;
}

const PHYSICAL: Record<string, boolean> = { lift: true, blur: true, magnify: true };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const falloff = (distance: number, radius: number): number => {
  if (distance >= radius) return 0;
  const f = 1 - (distance / radius) ** 2;
  return f * f;
};

const randomFrom = (chars: string): string => {
  const pool = chars.length ? chars : ".:";
  return pool[Math.floor(Math.random() * pool.length)] ?? ".";
};

const ScrambledText: React.FC<ScrambledTextProps> = ({
  radius = 100,
  duration = 1.2,
  speed = 0.5,
  scrambleChars = ".:",
  scrambleColor = "",
  effect = "scramble",
  strength = 1,
  trail = 0.6,
  clickBurst = true,
  intro = true,
  replayOnEnter = false,
  fontFamily = "",
  color = "",
  className = "",
  style = {},
  children,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLParagraphElement>(null);
  const settingsRef = useRef({ radius, duration, speed, scrambleChars, scrambleColor, effect, strength, trail, clickBurst });
  settingsRef.current = { radius, duration, speed, scrambleChars, scrambleColor, effect, strength, trail, clickBurst };

  const text = typeof children === "string" ? children : null;
  const originalChars = React.useMemo(() => (text ? Array.from(text) : []), [text]);
  // Group characters into words so inline-block glyphs can never break a word
  // in half; the space glyphs stay as their own breakable token.
  const wordGroups = React.useMemo(() => {
    const groups: string[][] = [];
    let word: string[] = [];
    for (const char of originalChars) {
      if (char === " ") {
        if (word.length) groups.push(word);
        groups.push([" "]);
        word = [];
      } else {
        word.push(char);
      }
    }
    if (word.length) groups.push(word);
    return groups;
  }, [originalChars]);

  const wordStartIndexes = React.useMemo(() => {
    const starts: number[] = [];
    let index = 0;
    for (const group of wordGroups) {
      starts.push(index);
      index += group.length;
    }
    return starts;
  }, [wordGroups]);

  const [fontsReady, setFontsReady] = useState(
    () => typeof document === "undefined" || !document.fonts || document.fonts.status === "loaded"
  );

  useEffect(() => {
    if (fontsReady) return undefined;
    let live = true;
    document.fonts.ready
      .then(() => {
        if (live) setFontsReady(true);
      })
      .catch((error: unknown) => {
        console.warn("ScrambledText: font loading failed, measuring with fallback metrics.", error);
        if (live) setFontsReady(true);
      });
    return () => {
      live = false;
    };
  }, [fontsReady]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const line = lineRef.current;
    if (!root || !line || !text) return undefined;

    const chars = Array.from(line.querySelectorAll<HTMLElement>(".scrambled-text__char"));
    const glyphs = chars.map((char) => char.querySelector<HTMLElement>(".scrambled-text__glyph"));
    if (!chars.length || glyphs.some((glyph) => !glyph)) return undefined;
    const safeGlyphs = glyphs as HTMLElement[];

    const originals = originalChars.slice();
    const points: CharPoint[] = originals.map(() => ({ x: 0, y: 0, energy: 0, dx: 0, dy: 0, shown: false }));
    const tweens: (Tween | null)[] = originals.map(() => null);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: 0, y: 0, sx: 0, sy: 0, inside: false };
    const waves: Wave[] = [];
    let measured = false;
    let fontPx = 16;
    let raf = 0;
    let last = 0;
    let moveFrame = 0;
    let alive = true;
    let observer: IntersectionObserver | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const randomGlyph = () => {
      const scrambled = randomFrom(settingsRef.current.scrambleChars);
      return scrambled;
    };

    const paintGlyph = (index: number, value: string, scrambled: boolean) => {
      const glyph = safeGlyphs[index];
      glyph.textContent = value;
      glyph.style.color = scrambled && settingsRef.current.scrambleColor ? settingsRef.current.scrambleColor : "";
    };

    const startScramble = (index: number, durationSec: number, revealSec = 0) => {
      if (index < 0 || index >= safeGlyphs.length) return;
      tweens[index] = {
        start: performance.now(),
        duration: Math.max(0.08, durationSec),
        reveal: Math.max(0, revealSec),
        lastGlyph: 0,
      };
      wake();
    };

    const offsetOf = (el: HTMLElement): [number, number] => {
      let x = 0;
      let y = 0;
      for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) {
        x += node.offsetLeft;
        y += node.offsetTop;
      }
      return [x, y];
    };

    const measure = () => {
      fontPx = parseFloat(window.getComputedStyle(line).fontSize) || 16;
      const [rootX, rootY] = offsetOf(root);
      chars.forEach((char, i) => {
        const [x, y] = offsetOf(char);
        points[i].x = x - rootX + char.offsetWidth / 2;
        points[i].y = y - rootY + char.offsetHeight / 2;
      });
      measured = true;
    };

    const toLocal = (event: PointerEvent): [number, number] => {
      const rect = root.getBoundingClientRect();
      const scaleX = root.offsetWidth ? rect.width / root.offsetWidth : 1;
      const scaleY = root.offsetHeight ? rect.height / root.offsetHeight : 1;
      return [(event.clientX - rect.left) / (scaleX || 1), (event.clientY - rect.top) / (scaleY || 1)];
    };

    const clearChar = (i: number) => {
      const char = chars[i];
      char.style.transform = "";
      char.style.filter = "";
      char.style.opacity = "";
      char.style.zIndex = "";
      points[i].shown = false;
    };

    const paintChar = (i: number, mode: string, amount: number) => {
      const p = points[i];
      const e = p.energy;
      if (e < 0.001) {
        if (p.shown) clearChar(i);
        return;
      }
      const char = chars[i];
      p.shown = true;
      if (mode === "lift") {
        char.style.transform = `translate3d(0, ${(-e * fontPx * 0.75 * amount).toFixed(2)}px, 0)`;
      } else if (mode === "blur") {
        char.style.filter = `blur(${(e * fontPx * 0.24 * amount).toFixed(2)}px)`;
        char.style.opacity = (1 - e * Math.min(0.7, 0.45 * amount)).toFixed(3);
        char.style.transform = `scale(${(1 + e * 0.15 * amount).toFixed(4)})`;
      } else {
        char.style.transform = `translate3d(${p.dx.toFixed(2)}px, ${p.dy.toFixed(2)}px, 0) scale(${(
          1 + e * 0.85 * amount
        ).toFixed(4)})`;
        char.style.zIndex = `${Math.round(e * 10)}`;
      }
    };

    const tick = (now: number) => {
      raf = 0;
      if (!alive) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      if (!measured) measure();
      const s = settingsRef.current;
      const mode = PHYSICAL[s.effect] && !reduce ? s.effect : "";
      const amount = Math.max(0, s.strength);
      const reach = Math.max(1, s.radius);
      const width = Math.max(fontPx * 1.3, 16);
      const swell = mode === "magnify" ? 0.55 : 1;
      const follow = 1 - Math.exp(-dt / 0.06);
      const attack = 1 - Math.exp(-dt / 0.08);
      const release = 1 - Math.exp(-dt / Math.max(0.04, s.trail / 3));
      pointer.sx += (pointer.x - pointer.sx) * follow;
      pointer.sy += (pointer.y - pointer.sy) * follow;

      let active = false;

      for (let i = 0; i < tweens.length; i += 1) {
        const tween = tweens[i];
        if (!tween) continue;
        const elapsed = (now - tween.start) / 1000;
        const progress = clamp((elapsed - tween.reveal) / tween.duration, 0, 1);
        if (progress >= 1) {
          paintGlyph(i, originals[i], false);
          tweens[i] = null;
          continue;
        }
        active = true;
        const glyphAge = Math.round(progress * 20);
        if (glyphAge !== tween.lastGlyph || elapsed < tween.reveal) {
          tween.lastGlyph = glyphAge;
          paintGlyph(i, randomGlyph(), true);
        }
      }

      for (const wave of waves) {
        wave.age += dt;
        const t = Math.min(1, wave.age / wave.life);
        wave.r = wave.reach * (1 - (1 - t) * (1 - t));
        wave.fade = t < 0.75 ? 1 : 1 - ((t - 0.75) / 0.25) ** 2;
      }

      let busy = waves.length > 0 || Math.abs(pointer.x - pointer.sx) + Math.abs(pointer.y - pointer.sy) > 0.2;
      for (let i = 0; i < chars.length; i += 1) {
        const p = points[i];
        let target = 0;
        let tx = 0;
        let ty = 0;
        if (mode && pointer.inside) {
          const ax = p.x - pointer.sx;
          const ay = p.y - pointer.sy;
          target = falloff(Math.hypot(ax, ay), reach);
          tx = ax * 0.5 * amount * target;
          ty = ay * 0.5 * amount * target;
        }
        for (const wave of waves) {
          const ax = p.x - wave.x;
          const ay = p.y - wave.y;
          const d = Math.hypot(ax, ay);
          const strengthAt = 1 - (0.6 * d) / wave.reach;
          if (!wave.hit[i] && d <= wave.r) {
            wave.hit[i] = 1;
            startScramble(i, Math.max(0.2, s.duration * (0.2 + 0.5 * strengthAt)));
          }
          if (mode) {
            const band = swell * strengthAt * wave.fade * Math.exp(-(((d - wave.r) / width) ** 2));
            if (band > target) {
              const push = (fontPx * 0.6 * amount * band) / (d || 1);
              target = band;
              tx = ax * push;
              ty = ay * push;
            }
          }
        }
        const k = target > p.energy ? attack : release;
        p.energy += (target - p.energy) * k;
        if (Math.abs(target - p.energy) > 0.0005) busy = true;
        if (mode === "magnify") {
          p.dx += (tx - p.dx) * k;
          p.dy += (ty - p.dy) * k;
        }
        if (!mode) {
          if (p.shown) clearChar(i);
          continue;
        }
        paintChar(i, mode, amount);
      }

      for (let j = waves.length - 1; j >= 0; j -= 1) {
        if (waves[j].age >= waves[j].life) waves.splice(j, 1);
      }

      if (busy || active || tweens.some(Boolean)) raf = requestAnimationFrame(tick);
      else last = 0;
    };

    function wake() {
      if (!raf && alive) raf = requestAnimationFrame(tick);
    }

    const scrambleNearPointer = () => {
      moveFrame = 0;
      if (!measured) measure();
      const { radius: r, duration: d } = settingsRef.current;
      for (let i = 0; i < safeGlyphs.length; i += 1) {
        const p = points[i];
        const dist = Math.hypot(pointer.x - p.x, pointer.y - p.y);
        if (dist < r) startScramble(i, d * (1 - dist / r));
      }
    };

    const handleEnter = () => {
      measured = false;
    };

    const handleMove = (event: PointerEvent) => {
      const [x, y] = toLocal(event);
      pointer.x = x;
      pointer.y = y;
      if (!pointer.inside) {
        pointer.sx = x;
        pointer.sy = y;
        pointer.inside = true;
      }
      if (PHYSICAL[settingsRef.current.effect]) {
        if (!reduce) wake();
      } else if (!moveFrame) {
        moveFrame = requestAnimationFrame(scrambleNearPointer);
      }
    };

    const handleLeave = () => {
      pointer.inside = false;
      wake();
    };

    const handleDown = (event: PointerEvent) => {
      if (!settingsRef.current.clickBurst || (event.pointerType === "mouse" && event.button !== 0)) return;
      if (!measured) measure();
      const [x, y] = toLocal(event);
      let reach = 0;
      for (const p of points) reach = Math.max(reach, Math.hypot(p.x - x, p.y - y));
      reach += fontPx;
      if (waves.length > 3) waves.shift();
      waves.push({
        x,
        y,
        age: 0,
        r: 0,
        fade: 1,
        reach,
        life: 0.45 + reach / 1100,
        hit: new Uint8Array(chars.length),
      });
      wake();
    };

    const handleResize = () => {
      measured = false;
    };

    if (intro && !reduce) {
      safeGlyphs.forEach((_, i) => paintGlyph(i, randomGlyph(), true));
      let hasPlayed = false;
      const io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            if (hasPlayed && !replayOnEnter) return;
            hasPlayed = true;
            if (!replayOnEnter) io.disconnect();
            const introLength = settingsRef.current.duration;
            safeGlyphs.forEach((_, index) => {
              const reveal = 0.15 + introLength * (0.75 * (index / safeGlyphs.length) + 0.25 * Math.random());
              startScramble(index, reveal + 0.1, reveal);
            });
          } else if (replayOnEnter && hasPlayed) {
            for (let i = 0; i < tweens.length; i += 1) tweens[i] = null;
            safeGlyphs.forEach((_, i) => paintGlyph(i, randomGlyph(), true));
          }
        },
        { threshold: 0 }
      );
      io.observe(root);
      observer = io;
    }

    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(root);
    document.fonts?.ready
      .then(() => {
        measured = false;
      })
      .catch((error: unknown) => {
        console.warn("ScrambledText: font readiness probe failed.", error);
      });

    root.addEventListener("pointerenter", handleEnter);
    root.addEventListener("pointermove", handleMove);
    root.addEventListener("pointerleave", handleLeave);
    root.addEventListener("pointerdown", handleDown);

    return () => {
      alive = false;
      root.removeEventListener("pointerenter", handleEnter);
      root.removeEventListener("pointermove", handleMove);
      root.removeEventListener("pointerleave", handleLeave);
      root.removeEventListener("pointerdown", handleDown);
      resizeObserver?.disconnect();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(moveFrame);
      observer?.disconnect();
      chars.forEach((_, i) => clearChar(i));
      safeGlyphs.forEach((glyph, i) => {
        glyph.textContent = originals[i];
        glyph.style.color = "";
      });
    };
    // Original props are read through settingsRef; only the text, intro flag and
    // font-readiness gate should rebuild the split.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, intro, replayOnEnter, fontsReady]);

  if (!text) {
    return (
      <div className={`scrambled-text ${className}`} style={{ ...style, ...(color ? { color } : null), ...(fontFamily ? { fontFamily } : null) }}>
        <span className="scrambled-text-sr">{children}</span>
        <p aria-hidden="true">{children}</p>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`scrambled-text ${className}`}
      style={{ ...style, ...(color ? { color } : null), ...(fontFamily ? { fontFamily } : null) }}
    >
      <span className="scrambled-text-sr">{children}</span>
      <p key={text} ref={lineRef} aria-hidden="true">
        {wordGroups.map((group, wordIndex) => (
          <span className="scrambled-text__word" key={`w-${wordIndex}`}>
            {group.map((char, charIndex) => {
              const index = wordStartIndexes[wordIndex] + charIndex;
              return (
                <span className="scrambled-text__char" key={`${index}-${char}`}>
                  <span className="scrambled-text__sizer">{char}</span>
                  <span className="scrambled-text__glyph">{char}</span>
                </span>
              );
            })}
          </span>
        ))}
      </p>
    </div>
  );
};

export default ScrambledText;
