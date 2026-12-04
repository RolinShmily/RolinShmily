import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { PROJECTS } from "../data/projects";
import { useI18n } from "../i18n/context";
import { FlexCarousel, type FlexCarouselItem } from "./FlexCarousel";
import { SectionBackground } from "./SectionBackground";
import { SideRays } from "./SideRays";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useScrollLock } from "../hooks/useScrollLock";
import WakeSlider from "./WakeSlider/WakeSlider";
import ScrambledText from "./ScrambledText/ScrambledText";
import StarBorder from "./StarBorder/StarBorder";

const TechText = lazy(() => import("./TechText/TechText"));

const clamp01 = (value: number): number => (value < 0 ? 0 : value > 1 ? 1 : value);

export const Works: React.FC = () => {
  const { t } = useI18n();
  const wide = useMediaQuery("(min-width: 901px)");
  const compact = useMediaQuery("(max-width: 700px)");
  const reducedMotion = useReducedMotion();
  const pinned = wide && !reducedMotion;

  const carouselItems = useMemo<FlexCarouselItem[]>(
    () =>
      PROJECTS.map((project) => {
        const trans = t.works.projects[project.id];
        return {
          id: project.id,
          src: project.image,
          alt: project.alt,
          title: trans?.title || project.title,
          subtitle: trans?.description || project.description,
          url: project.url,
        };
      }),
    [t.works.projects]
  );

  /**
   * 0..1 through the section's vertical travel. The carousel maps this onto its
   * horizontal axis, so the page scroll drives the gallery while the stage
   * itself stays pinned. Only created on widths where the pin is active.
   */
  const progressSource = useMemo(() => {
    if (!pinned) return undefined;
    return () => {
      const section = document.getElementById("works");
      if (!section) return 0;
      const rect = section.getBoundingClientRect();
      const travel = section.offsetHeight - window.innerHeight;
      if (travel <= 1) return 0;
      return clamp01(-rect.top / travel);
    };
  }, [pinned]);

  /** Eased 0..1 mirror of the pinned horizontal travel for the WakeSlider foot. */
  const [worksP, setWorksP] = useState(0);
  useEffect(() => {
    if (!pinned) return undefined;
    let raf = 0;
    let shown = 0;
    const read = () => {
      const section = document.getElementById("works");
      let target = 0;
      if (section) {
        const rect = section.getBoundingClientRect();
        const travel = section.offsetHeight - window.innerHeight;
        target = travel > 1 ? clamp01(-rect.top / travel) : 0;
      }
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        shown += (target - shown) * 0.15;
        if (Math.abs(target - shown) < 0.0005) {
          shown = target;
          raf = 0;
        } else {
          raf = requestAnimationFrame(read);
        }
        setWorksP((current) => (Math.abs(current - shown) < 0.0005 ? current : shown));
      });
    };
    const onScroll = read;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    read();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pinned]);

  /** Drag the slider → seek the page to the matching spot (page owns the scroll). */
  const onSeek = useCallback((value: number) => {
    const section = document.getElementById("works");
    if (!section) return;
    const travel = section.offsetHeight - window.innerHeight;
    if (travel <= 1) return;
    window.scrollTo({ top: section.offsetTop + (clamp01(value / 100) * travel), behavior: "auto" });
  }, []);

  // Two-stage click: stage one opens the single-project preview overlay, stage
  // two (inside the overlay) opens the live project.
  const [preview, setPreview] = useState<FlexCarouselItem | null>(null);
  useScrollLock(preview !== null);

  useEffect(() => {
    if (!preview) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreview(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preview]);

  const openProject = useCallback((item: FlexCarouselItem) => {
    if (item.url) window.open(item.url, "_blank", "noopener,noreferrer");
  }, []);

  const onCardActivate = useCallback(
    (index: number) => {
      const item = carouselItems[index];
      if (item) setPreview(item);
    },
    [carouselItems]
  );

  return (
    <section id="works" className="section works-section" aria-labelledby="works-title">
      <div className="works-pin">
        <SectionBackground variant="aurora" />

        {wide && !reducedMotion && (
          <div className="works-rays" aria-hidden="true">
            <SideRays
              origin="top-right"
              rayColor1="#e6e4ec"
              rayColor2="#f75c7e"
              blend={0.32}
              speed={1.05}
              intensity={0.72}
              spread={1.6}
              density={3.6}
              sharpness={0.4}
              falloff={1.8}
              glow={0.62}
              saturation={0.55}
              dust={0.06}
              followMouse={false}
              opacity={0.42}
            />
          </div>
        )}

        <div className="works-head">
          <div className="works-head__title">
            <h2 id="works-title" className="sr-only">
              {t.works.title}
            </h2>
            <div className="works-tech-text" aria-hidden="true">
              <Suspense fallback={<span className="works-title-fallback">{t.works.title}</span>}>
                <TechText
                  text={t.works.title}
                  fontFamily={'"Inter Variable", system-ui, sans-serif'}
                  fontWeight={700}
                  fontSize={compact ? 64 : 132}
                  letterSpacing={-0.04}
                  color="#f4f4f5"
                  accentColor="#f75c7e"
                  align="left"
                  reach={220}
                  softness={0.75}
                  dashLength={5}
                  dashGap={4}
                  strokeWidth={1.4}
                  lineStyle="dashed"
                  reveal="letter"
                  specks={12}
                  selection={false}
                  labels={false}
                  draggable={wide}
                  bounce={0.45}
                  sweep
                  speed={1}
                  clickKick
                  intro="type"
                  introDuration={1.6}
                />
              </Suspense>
            </div>
          </div>
          <p className="works-subtitle">{t.works.subtitle}</p>
        </div>

        <div className="works-stage">
          <FlexCarousel
            items={carouselItems}
            visitLabel={t.works.visit}
            progressSource={progressSource}
            onCardActivate={onCardActivate}
            onOpen={openProject}
            cardHeight={0.74}
            gap={34}
            radius={24}
            bend={0.26}
            dispersion={0.3}
          />
        </div>

        <div className="works-foot">
          <ScrambledText className="works-scroll-hint" scrambleChars=".:." intro speed={1.2} radius={90}>
            {t.works.scrollHint}
          </ScrambledText>
          <WakeSlider
            value={Math.round(worksP * 100)}
            onChange={onSeek}
            bars={30}
            height={30}
            restHeight={4}
            gap={3}
            fillColor="#f75c7e"
            trackColor="rgba(255,255,255,0.1)"
            crestColor="#f8a9ba"
            sensitivity={1.6}
            reach={7}
            skew={0.55}
            glide={0.4}
            smoothing={90}
            ariaLabel={t.works.scrollHint}
          />
        </div>
      </div>

      {preview &&
        createPortal(
          <div className="works-preview" role="dialog" aria-modal="true" aria-label={preview.title} onClick={() => setPreview(null)}>
            <figure className="works-preview__card" onClick={(event) => event.stopPropagation()}>
              <img src={preview.src} alt={preview.alt || preview.title} />
              <figcaption className="works-preview__caption">
                <h3>{preview.title}</h3>
                {preview.subtitle && <p>{preview.subtitle}</p>}
                <div className="works-preview__actions">
                  {preview.url && (
                    <StarBorder
                      onClick={() => openProject(preview)}
                      color="#f75c7e"
                      rounding={14}
                      trailLength={0.24}
                      stars={1}
                      glow={0.55}
                      backgroundColor="rgba(13,13,17,0.85)"
                      textColor="#f4f4f5"
                    >
                      <span>{t.works.visit}</span>
                      <svg width="14" height="14" strokeWidth="2.2" aria-hidden="true">
                        <use href="#icon-arrow-out" />
                      </svg>
                    </StarBorder>
                  )}
                </div>
              </figcaption>
            </figure>
            <button
              type="button"
              className="works-preview__close"
              onClick={() => setPreview(null)}
              aria-label={t.gallery.close}
            >
              ×
            </button>
          </div>,
          document.body
        )}
    </section>
  );
};