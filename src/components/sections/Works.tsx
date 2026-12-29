import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { PROJECTS } from "../../data/projects";
import { useI18n } from "../../i18n/context";
import type { FlexCarouselItem } from "../effects/FlexCarousel/FlexCarousel";
import { SectionBackground } from "../common/SectionBackground";
import { SectionHeading } from "../common/SectionHeading";
import { DeferredStage } from "../common/DeferredStage";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import AnimatedContent from "../effects/AnimatedContent/AnimatedContent";

const FlexCarousel = lazy(() => import("../effects/FlexCarousel/FlexCarousel"));
const MorphSlider = lazy(() => import("../effects/MorphSlider/MorphSlider"));
const WakeSlider = lazy(() => import("../effects/WakeSlider/WakeSlider"));
const ScrambledText = lazy(() => import("../effects/ScrambledText/ScrambledText"));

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
    const readTarget = () => {
      const section = document.getElementById("works");
      if (!section) return 0;
      const rect = section.getBoundingClientRect();
      const travel = section.offsetHeight - window.innerHeight;
      return travel > 1 ? clamp01(-rect.top / travel) : 0;
    };
    // Each scroll event only kicks the loop; the easing itself has to keep
    // running after scrolling stops, otherwise `shown` freezes part-way and the
    // slider never lands on the real progress.
    const tick = () => {
      const target = readTarget();
      // Sweep briskly across the full bar when wrapping between last ↔ first.
      const factor = Math.abs(target - shown) > 0.35 ? 0.24 : 0.16;
      shown += (target - shown) * factor;
      if (Math.abs(target - shown) < 0.0005) {
        shown = target;
        raf = 0;
      } else {
        raf = requestAnimationFrame(tick);
      }
      setWorksP((current) => (Math.abs(current - shown) < 0.0005 ? current : shown));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pinned]);

  /** Drag the slider or carousel → seek the page immediately (overriding CSS smooth scroll). */
  const onSeek = useCallback((value: number) => {
    const section = document.getElementById("works");
    if (!section) return;
    const travel = section.offsetHeight - window.innerHeight;
    if (travel <= 1) return;
    window.scrollTo({ top: section.offsetTop + clamp01(value / 100) * travel, behavior: "instant" });
  }, []);

  const openProject = useCallback((item: FlexCarouselItem) => {
    if (item.url) window.open(item.url, "_blank", "noopener,noreferrer");
  }, []);

  return (
    <section id="works" className="section works-section" aria-labelledby="works-title">
      <div className="works-pin">
        {wide && (
          <DeferredStage className="works-aurora-stage" rootMargin="40% 0px" ariaHidden>
            <SectionBackground variant="aurora" />
          </DeferredStage>
        )}

        <div className="works-head">
          <SectionHeading id="works-title" title={t.works.title} prefix="works" compact={compact} wide={wide} />
          <Suspense fallback={<p className="works-subtitle">{t.works.subtitle}</p>}>
            <ScrambledText className="works-subtitle" scrambleChars=".:." intro replayOnEnter speed={1.2} radius={95}>
              {t.works.subtitle}
            </ScrambledText>
          </Suspense>
        </div>

        <div className="works-stage">
          <AnimatedContent distance={26} scale={0.985} duration={0.78} delay={80} threshold={0.06} replay className="works-stage-anim">
            <Suspense fallback={null}>
              {wide ? (
                <FlexCarousel
                  items={carouselItems}
                  visitLabel={t.works.visit}
                  progressSource={progressSource}
                  onDragProgress={(p) => onSeek(p * 100)}
                  focusOnClick
                  onOpen={openProject}
                  cardHeight={0.51}
                  gap={34}
                  radius={24}
                  bend={-0.12}
                  dispersion={0.28}
                />
              ) : (
                <MorphSlider
                  items={carouselItems}
                  visitLabel={t.works.visit}
                  onOpen={openProject}
                  dividerSlot={
                    <DeferredStage className="works-mobile-aurora" rootMargin="40% 0px" ariaHidden>
                      <SectionBackground variant="aurora" bandHeight={0.5} interactive={false} />
                    </DeferredStage>
                  }
                />
              )}
            </Suspense>
          </AnimatedContent>
        </div>

        {wide && (
          <AnimatedContent distance={18} duration={0.68} delay={140} threshold={0.05} replay className="works-foot-anim">
            <div className="works-foot">
              <Suspense fallback={<span className="works-scroll-hint">{t.works.scrollHint}</span>}>
                <ScrambledText className="works-scroll-hint" scrambleChars=".:." intro replayOnEnter speed={1.2} radius={90}>
                  {t.works.scrollHint}
                </ScrambledText>
              </Suspense>
              <Suspense fallback={null}>
                <WakeSlider
                  value={Math.round(worksP * 100)}
                  onChange={onSeek}
                  bars={30}
                  height={30}
                  restHeight={4}
                  gap={3}
                  fillColor="#f4f4f5"
                  trackColor="rgba(255,255,255,0.1)"
                  crestColor="#a1a1aa"
                  sensitivity={1.6}
                  reach={7}
                  skew={0.55}
                  glide={0.4}
                  smoothing={90}
                  ariaLabel={t.works.scrollHint}
                />
              </Suspense>
            </div>
          </AnimatedContent>
        )}
      </div>
    </section>
  );
};