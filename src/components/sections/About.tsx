import React, { forwardRef, lazy, Suspense } from "react";
import { useI18n } from "../../i18n/context";
import { DeferredStage } from "../common/DeferredStage";
import { SectionHeading } from "../common/SectionHeading";
import AnimatedContent from "../effects/AnimatedContent/AnimatedContent";
import { ABOUT_LINKS } from "../../data/aboutLinks";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import type { AboutLinkKey } from "../../i18n/types";

const LightRays = lazy(() => import("../effects/LightRays/LightRays"));

/**
 * Natural running paragraphs (antfu.me style) with inline icon+label links.
 * Each link keeps its brand colour and full-colour icon with a plain
 * underline — no tinted box. Paragraphs stay native selectable HTML text and
 * enter via block-level AnimatedContent (replaying on viewport re-entry).
 */

/* eslint-disable react/display-name */
const AboutLink = forwardRef<HTMLAnchorElement, { id: AboutLinkKey }>(({ id }, ref) => {
  const { t } = useI18n();
  const def = ABOUT_LINKS[id];

  return (
    <a
      ref={ref}
      href={def.href}
      target="_blank"
      rel="noopener noreferrer"
      title={def.title}
      className="about-link"
      data-link={id}
      style={{ "--link-color": def.color } as React.CSSProperties}
    >
      <img className="about-link__icon" src={def.icon} alt="" aria-hidden="true" loading="lazy" />
      <span className="about-link__label">{t.about.linkLabels[id]}</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
});
/* eslint-enable react/display-name */

const LINK_TOKEN = /\{\{(\w+)\}\}/g;

/** Punctuation that must never be stranded at the start of a wrapped line. */
const TRAILING_PUNCT = /^([,.;:!?)\]]+)/;

/**
 * Split narrative text on `{{token}}` placeholders, threading inline links
 * through native text nodes. Punctuation that directly follows a link is
 * folded into the same `nowrap` group so a line wrap can never strand a lone
 * `,` or `.` at the start of the next line.
 */
function renderNarrative(text: string, keyPrefix: string) {
  const parts = text.split(LINK_TOKEN);
  const nodes: React.ReactNode[] = [];

  parts.forEach((part, index) => {
    if (index % 2 === 0) {
      if (part) nodes.push(part);
      return;
    }

    const id = part as AboutLinkKey;
    if (!(id in ABOUT_LINKS)) {
      nodes.push(<span key={`${keyPrefix}-l-${index}`} className="about-link--missing">{`{{${part}}}`}</span>);
      return;
    }

    const next = parts[index + 1] ?? "";
    const punct = TRAILING_PUNCT.exec(next)?.[1] ?? "";
    if (punct) parts[index + 1] = next.slice(punct.length);

    nodes.push(
      <span key={`${keyPrefix}-l-${index}`} className="about-link-group">
        <AboutLink id={id} />
        {punct}
      </span>
    );
  });

  return nodes;
}

/**
 * A central LightRays beam drops in from above the section. The heading shares
 * SectionHeading with Works — identical TechText props, box, and top anchor —
 * so the two section titles line up in style and vertical position.
 */
export const About: React.FC = () => {
  const { t } = useI18n();
  const compact = useMediaQuery("(max-width: 700px)");
  const wide = useMediaQuery("(min-width: 901px)");

  return (
    <section id="about" className="snap-section section about-section" aria-labelledby="about-title">
      <DeferredStage className="about-rays" rootMargin="40% 0px" ariaHidden>
        <Suspense fallback={null}>
          <LightRays
            raysOrigin="top-center"
            raysColor="#ffffff"
            raysSpeed={1}
            lightSpread={0.62}
            rayLength={3}
            rayDensity={1.15}
            raySharpness={0.42}
            glow={0.55}
            haze={0.28}
            atmosphere={1}
            intensity={1.05}
            fadeDistance={1.15}
            saturation={1}
            followMouse={wide}
            mouseInfluence={0.12}
            cursorShadow={wide}
            clickPulse
            intro={false}
            maxDevicePixelRatio={compact ? 1.15 : 1.5}
            opacity={1}
          />
        </Suspense>
      </DeferredStage>

      <div className="about-frame">
        <header className="about-head">
          <SectionHeading id="about-title" title={t.about.title} prefix="about" compact={compact} wide={wide} />
        </header>

        <div className="about-narrative">
          {t.about.narrative.map((paragraph, index) => (
            <AnimatedContent
              key={index}
              distance={22}
              blur={4}
              duration={0.75}
              delay={index * 110}
              threshold={0.12}
              replay
            >
              <p className="about-narrative__p">{renderNarrative(paragraph, `p${index}`)}</p>
            </AnimatedContent>
          ))}
        </div>
      </div>
    </section>
  );
};
