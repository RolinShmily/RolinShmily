import React, { useEffect, useRef } from "react";
import HalftoneReveal from "./HalftoneReveal/HalftoneReveal";
import { HERO_HALFTONE_PROPS } from "../data/heroPortrait";
import { useHeroPortraitMode } from "../hooks/useHeroPortraitMode";

type SectionId = "hero" | "about" | "works" | "footer";
type BloomTexture = "dots" | "grid" | "rings";

interface SectionMetric {
  top: number;
  height: number;
}

interface AnchorMetric {
  el: HTMLElement;
  docX: number;
  docY: number;
  radius: number;
}

interface PairConfig {
  id: string;
  from: SectionId;
  to: SectionId;
  originSelector: string;
  texture: BloomTexture;
  rgb: string;
  rgb2: string;
  strength: number;
  /** Hero → About is handled by the fixed portrait expansion on desktop. */
  desktop: boolean;
}

const PAIRS: PairConfig[] = [
  {
    id: "hero-about",
    from: "hero",
    to: "about",
    originSelector: '[data-bloom-origin="hero-portrait"]',
    texture: "dots",
    rgb: "244, 244, 245",
    rgb2: "244, 244, 245",
    strength: 0.85,
    desktop: false,
  },
  {
    id: "about-works",
    from: "about",
    to: "works",
    originSelector: '[data-bloom-origin="about-hub"]',
    texture: "grid",
    rgb: "220, 217, 232",
    rgb2: "244, 244, 245",
    strength: 0.8,
    desktop: true,
  },
  {
    id: "works-footer",
    from: "works",
    to: "footer",
    originSelector: '[data-bloom-origin="works-stage"]',
    texture: "rings",
    rgb: "244, 244, 245",
    rgb2: "255, 255, 255",
    strength: 0.75,
    desktop: true,
  },
];

const clamp01 = (value: number): number => (value < 0 ? 0 : value > 1 ? 1 : value);

const smoothstep = (edge0: number, edge1: number, value: number): number => {
  const t = clamp01((value - edge0) / (edge1 - edge0 || 1e-6));
  return t * t * (3 - 2 * t);
};

const easeOutCubic = (value: number): number => 1 - Math.pow(1 - clamp01(value), 3);

/**
 * Single scroll driver for the cross-section continuity effects:
 * - the fixed hero portrait that grows from the left 58% to full bleed while
 *   scrolling from Hero into About (desktop, ScrollExpand-style math);
 * - an anchor bloom disc that expands from an element of the outgoing section
 *   for About → Works and Works → Connect (all sizes).
 *
 * One passive scroll listener and at most one rAF; writes only CSS variables.
 */
export const ScrollTransitions: React.FC = () => {
  const mode = useHeroPortraitMode();
  const stageRef = useRef<HTMLDivElement>(null);
  const bloomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mode === "static") return undefined;

    const stage = stageRef.current;
    const bloom = bloomRef.current;
    if (!bloom) return undefined;

    const enabledPairs = PAIRS.filter((pair) => mode === "expand" || pair.desktop === false || pair.desktop);
    const pairs = mode === "expand" ? enabledPairs.filter((pair) => pair.desktop) : enabledPairs;

    let sections: Partial<Record<SectionId, SectionMetric>> = {};
    let anchors: Partial<Record<string, AnchorMetric>> = {};

    let raf = 0;
    let running = false;
    let lastTime = 0;
    let heroTarget = 0;
    let heroShown = 0;
    let bloomTarget = 0;
    let bloomShown = 0;
    let activePair: PairConfig | null = null;
    let highlighted: HTMLElement | null = null;

    const measureSection = (id: SectionId): SectionMetric | undefined => {
      const el = document.getElementById(id);
      if (!el) return undefined;
      const rect = el.getBoundingClientRect();
      return { top: rect.top + window.scrollY, height: rect.height };
    };

    const measure = () => {
      sections = {
        hero: measureSection("hero"),
        about: measureSection("about"),
        works: measureSection("works"),
        footer: measureSection("footer"),
      };

      const nextAnchors: Partial<Record<string, AnchorMetric>> = {};
      for (const pair of pairs) {
        const el = document.querySelector<HTMLElement>(pair.originSelector);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        nextAnchors[pair.id] = {
          el,
          docX: rect.left + rect.width / 2 + window.scrollX,
          docY: rect.top + rect.height / 2 + window.scrollY,
          radius: Math.max(rect.width, rect.height) / 2,
        };
      }
      anchors = nextAnchors;

      const base = Math.hypot(window.innerWidth, window.innerHeight);
      bloom.style.setProperty("--bloom-diameter", `${2 * base}px`);
    };

    const heroProgress = (): number => {
      if (mode !== "expand") return 0;
      const hero = sections.hero;
      const about = sections.about;
      if (!hero || !about) return 0;
      return clamp01((window.scrollY - hero.top) / Math.max(1, about.top - hero.top));
    };

    const resolveBloom = (): { pair: PairConfig; target: number } | null => {
      if (!pairs.length) return null;
      const y = window.scrollY;

      for (const pair of pairs) {
        const from = sections[pair.from];
        const to = sections[pair.to];
        if (!from || !to) continue;
        if (y >= from.top && y <= to.top) {
          return { pair, target: clamp01((y - from.top) / Math.max(1, to.top - from.top)) };
        }
      }

      let nearest: PairConfig | null = null;
      let nearestDistance = Infinity;
      let nearestTarget = 0;
      for (const pair of pairs) {
        const from = sections[pair.from];
        const to = sections[pair.to];
        if (!from || !to) continue;
        const startDistance = Math.abs(y - from.top);
        const endDistance = Math.abs(y - to.top);
        if (startDistance < nearestDistance) {
          nearestDistance = startDistance;
          nearest = pair;
          nearestTarget = 0;
        }
        if (endDistance < nearestDistance) {
          nearestDistance = endDistance;
          nearest = pair;
          nearestTarget = 1;
        }
      }
      return nearest ? { pair: nearest, target: nearestTarget } : null;
    };

    const writeHero = (shown: number) => {
      if (!stage) return;
      const eased = smoothstep(0, 1, shown);
      const opacity = 1 - smoothstep(0.84, 1, shown);
      stage.style.setProperty("--hero-p", eased.toFixed(4));
      stage.style.setProperty("--hero-opacity", opacity.toFixed(4));
      stage.dataset.hidden = opacity < 0.004 ? "true" : "false";
    };

    const writeBloom = (shown: number, pair: PairConfig | null) => {
      if (!pair) {
        bloom.style.setProperty("--bloom-opacity", "0");
        return;
      }
      const anchor = anchors[pair.id];
      if (!anchor) {
        bloom.style.setProperty("--bloom-opacity", "0");
        return;
      }

      const eased = easeOutCubic(shown);
      const ox = anchor.docX - window.scrollX;
      const oy = anchor.docY - window.scrollY;
      const base = Math.hypot(window.innerWidth, window.innerHeight);

      const corners: Array<[number, number]> = [
        [0, 0],
        [window.innerWidth, 0],
        [0, window.innerHeight],
        [window.innerWidth, window.innerHeight],
      ];
      let farthest = 0;
      for (const [cx, cy] of corners) {
        farthest = Math.max(farthest, Math.hypot(cx - ox, cy - oy));
      }

      const startScale = Math.max(0.03, anchor.radius / base);
      const endScale = Math.max(startScale, farthest / base);
      const scale = startScale + (endScale - startScale) * eased;
      const opacity = Math.pow(Math.sin(Math.PI * clamp01(shown)), 0.9) * pair.strength;

      bloom.style.setProperty("--bloom-x", `${ox.toFixed(1)}px`);
      bloom.style.setProperty("--bloom-y", `${oy.toFixed(1)}px`);
      bloom.style.setProperty("--bloom-scale", scale.toFixed(4));
      bloom.style.setProperty("--bloom-opacity", opacity.toFixed(4));

      if (bloom.dataset.pair !== pair.id) {
        bloom.dataset.pair = pair.id;
        bloom.dataset.texture = pair.texture;
        bloom.style.setProperty("--bloom-rgb", pair.rgb);
        bloom.style.setProperty("--bloom-rgb2", pair.rgb2);
      }

      if (opacity > 0.01) {
        if (highlighted !== anchor.el) {
          highlighted?.removeAttribute("data-bloom-active");
          highlighted = anchor.el;
          anchor.el.setAttribute("data-bloom-active", "");
        }
      } else if (highlighted) {
        highlighted.removeAttribute("data-bloom-active");
        highlighted = null;
      }
    };

    const readTargets = () => {
      heroTarget = mode === "expand" ? heroProgress() : 0;
      const resolved = resolveBloom();
      if (!resolved) {
        activePair = null;
        bloomTarget = 0;
        return;
      }
      if (resolved.pair.id !== activePair?.id) {
        activePair = resolved.pair;
        bloomTarget = resolved.target;
        bloomShown = resolved.target;
        return;
      }
      bloomTarget = resolved.target;
    };

    const tick = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = now;
      const k = 1 - Math.exp(-dt / 0.12);

      heroShown += (heroTarget - heroShown) * k;
      if (Math.abs(heroTarget - heroShown) < 0.0005) heroShown = heroTarget;
      writeHero(heroShown);

      bloomShown += (bloomTarget - bloomShown) * k;
      if (Math.abs(bloomTarget - bloomShown) < 0.0005) bloomShown = bloomTarget;
      writeBloom(bloomShown, activePair);

      if (heroShown === heroTarget && bloomShown === bloomTarget) {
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
      readTargets();
      kick();
    };

    const sync = () => {
      measure();
      readTargets();
      heroShown = heroTarget;
      bloomShown = bloomTarget;
      writeHero(heroShown);
      writeBloom(bloomShown, activePair);
    };

    const onResize = () => {
      sync();
    };

    sync();

    const rafSync = requestAnimationFrame(sync);
    const observer = new ResizeObserver(() => {
      sync();
    });
    if (document.body) observer.observe(document.body);

    let fontsReady = false;
    if (document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          fontsReady = true;
          sync();
        })
        .catch(() => undefined);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);

    return () => {
      cancelAnimationFrame(rafSync);
      if (raf) cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      highlighted?.removeAttribute("data-bloom-active");
      if (stage) {
        stage.style.removeProperty("--hero-p");
        stage.style.removeProperty("--hero-opacity");
        stage.removeAttribute("data-hidden");
      }
      bloom.style.removeProperty("--bloom-x");
      bloom.style.removeProperty("--bloom-y");
      bloom.style.removeProperty("--bloom-scale");
      bloom.style.removeProperty("--bloom-opacity");
      void fontsReady;
    };
  }, [mode]);

  return (
    <>
      {mode === "expand" && (
        <div ref={stageRef} className="hero-visual-stage" aria-hidden="true">
          <div className="hero-visual-stage__clip">
            <div className="hero-visual-stage__media">
              <HalftoneReveal {...HERO_HALFTONE_PROPS} />
            </div>
          </div>
          <div className="hero-visual-stage__scrim" />
        </div>
      )}

      {mode !== "static" && (
        <div ref={bloomRef} className="section-bloom" aria-hidden="true" data-texture="dots">
          <div className="section-bloom__pulse" />
        </div>
      )}
    </>
  );
};
