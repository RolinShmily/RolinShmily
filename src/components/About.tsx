import React, { Fragment, forwardRef, lazy, Suspense } from "react";
import { useI18n } from "../i18n/context";
import { SectionBackground } from "./SectionBackground";
import ScrollReveal from "./ScrollReveal/ScrollReveal";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { ABOUT_LINKS } from "../data/aboutLinks";
import { ABOUT_ICONS } from "../data/aboutIcons";
import type { AboutLinkKey } from "../i18n/types";

const TechText = lazy(() => import("./TechText/TechText"));

/**
 * Natural running paragraphs (antfu.me style) with inline icon+label links.
 * Links are neutral — no brand theme colours — and reveal word-by-word via
 * ScrollReveal (rise + blur).
 */

/* eslint-disable react/display-name */
const AboutLink = forwardRef<HTMLAnchorElement, { id: AboutLinkKey }>(({ id }, ref) => {
  const { t } = useI18n();
  const def = ABOUT_LINKS[id];
  const Icon = ABOUT_ICONS[id];

  return (
    <a
      ref={ref}
      href={def.href}
      target="_blank"
      rel="noopener noreferrer"
      title={def.title}
      className="about-link"
      data-link={id}
    >
      <span className="about-link__icon" aria-hidden="true">
        {Icon ? <Icon width={15} height={15} /> : null}
      </span>
      <span className="about-link__label">{t.about.linkLabels[id]}</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
});
/* eslint-enable react/display-name */

const LINK_TOKEN = /\{\{(\w+)\}\}/g;

/** Split narrative text on `{{token}}` placeholders, threading inline links through. */
function renderNarrative(text: string, keyPrefix: string) {
  const parts = text.split(LINK_TOKEN);
  const nodes: React.ReactNode[] = [];

  parts.forEach((part, index) => {
    if (index % 2 === 0) {
      if (part) nodes.push(<Fragment key={`${keyPrefix}-t-${index}`}>{part}</Fragment>);
    } else {
      const id = part as AboutLinkKey;
      if (id in ABOUT_LINKS) {
        nodes.push(<AboutLink key={`${keyPrefix}-l-${index}`} id={id} />);
      } else {
        nodes.push(<span key={`${keyPrefix}-l-${index}`} className="about-link--missing">{`{{${part}}}`}</span>);
      }
    }
  });

  return nodes;
}

/**
 * The SectionBackground renders behind the whole section. The narrative is a
 * simple running column of paragraphs, each wrapped in ScrollReveal so the
 * words rise + unblur as they scroll in.
 */
export const About: React.FC = () => {
  const { t } = useI18n();
  const wide = useMediaQuery("(min-width: 901px)");
  const compact = useMediaQuery("(max-width: 700px)");

  return (
    <section id="about" className="snap-section section about-section" aria-labelledby="about-title">
      <SectionBackground variant="hero-rays" />

      <div className="about-frame">
        <header className="about-head">
          <h2 id="about-title" className="section-title about-title">
            <Suspense fallback={<span className="about-title-fallback">{t.about.title}</span>}>
              <TechText
                text={t.about.title}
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
          </h2>
        </header>

        <div className="about-narrative">
          {t.about.narrative.map((paragraph, index) => (
            <div key={index} className="about-narrative__p">
              <ScrollReveal splitBy="words" effect="rise" enableBlur stagger={0.045} duration={0.85} baseOpacity={0.08}>
                {renderNarrative(paragraph, `p${index}`)}
              </ScrollReveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};