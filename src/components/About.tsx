import React, { Fragment, forwardRef } from "react";
import { useI18n } from "../i18n/context";
import { SideRays } from "./SideRays";
import ScrollReveal from "./ScrollReveal/ScrollReveal";
import { ABOUT_LINKS } from "../data/aboutLinks";
import type { AboutLinkKey } from "../i18n/types";

/**
 * Natural running paragraphs (antfu.me style) with inline icon+label links.
 * Each link keeps its brand colour and full-colour icon with a plain
 * underline — no tinted box — and reveals word-by-word via ScrollReveal
 * (rise + blur).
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
 * SideRays washes in from the top-right behind the whole section. The heading
 * is plain text — no canvas component — and shares Works' top anchor and frame
 * width so the two section titles line up. The narrative is a simple running
 * column of paragraphs, each wrapped in ScrollReveal so the words rise +
 * unblur as they scroll in.
 */
export const About: React.FC = () => {
  const { t } = useI18n();

  return (
    <section id="about" className="snap-section section about-section" aria-labelledby="about-title">
      <div className="about-rays" aria-hidden="true">
        <SideRays
          origin="top-right"
          rayColor1="#f4f4f5"
          rayColor2="#a1a1aa"
          blend={0.3}
          speed={1.05}
          intensity={1.5}
          spread={2.1}
          density={3.6}
          sharpness={0.4}
          falloff={1.35}
          glow={1.1}
          saturation={0.2}
          dust={0.06}
          followMouse={false}
          opacity={0.7}
        />
      </div>

      <div className="about-frame">
        <header className="about-head">
          <h2 id="about-title" className="section-title about-title">
            {t.about.title}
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
