import React, { forwardRef, lazy, Suspense } from "react";
import { useI18n } from "../i18n/context";
import { LightRays } from "./LightRays";
import ScrollReveal from "./ScrollReveal/ScrollReveal";
import { ABOUT_LINKS } from "../data/aboutLinks";
import { useMediaQuery } from "../hooks/useMediaQuery";
import type { AboutLinkKey } from "../i18n/types";

const TechText = lazy(() => import("./TechText/TechText"));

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

/** Punctuation that must never be stranded at the start of a wrapped line. */
const TRAILING_PUNCT = /^([,.;:!?)\]]+)/;

/**
 * Split narrative text on `{{token}}` placeholders, threading inline links
 * through.
 *
 * Text chunks are pushed as bare strings, never wrapped in `<Fragment>`:
 * `React.Children.toArray` does not flatten fragments, so a fragment would
 * reach ScrollReveal's `flattenPieces` as one atomic element and the
 * word-by-word reveal would silently never run. Punctuation that directly
 * follows a link is folded into the same `nowrap` group so a line wrap can
 * never leave a lone `,` or `.` at the start of the next line.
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
 * A central LightRays beam drops in from above the section. The heading is the
 * same TechText wordmark Works uses — identical props, box and top anchor — so
 * the two section titles line up in style and in vertical position. The
 * narrative is a simple running column of paragraphs, each wrapped in
 * ScrollReveal so the words rise + unblur as they scroll in.
 */
export const About: React.FC = () => {
  const { t } = useI18n();
  const compact = useMediaQuery("(max-width: 700px)");
  const wide = useMediaQuery("(min-width: 901px)");

  return (
    <section id="about" className="snap-section section about-section" aria-labelledby="about-title">
      <div className="about-rays" aria-hidden="true">
        <LightRays
          raysOrigin="top-center"
          raysColor="#f4f4f5"
          raysSpeed={0.7}
          lightSpread={0.8}
          rayLength={2.2}
          rayDensity={1.05}
          raySharpness={0.32}
          glow={0.5}
          haze={0.28}
          atmosphere={0.28}
          intensity={0.8}
          saturation={0.2}
          followMouse={false}
          cursorShadow={false}
          opacity={0.5}
        />
      </div>

      <div className="about-frame">
        <header className="about-head">
          <div className="about-head__title">
            <h2 id="about-title" className="sr-only">
              {t.about.title}
            </h2>
            <div className="about-tech-text" aria-hidden="true">
              <Suspense fallback={<span className="about-title-fallback">{t.about.title}</span>}>
                <TechText
                  text={t.about.title}
                  fontFamily={'"Inter Variable", system-ui, sans-serif'}
                  fontWeight={700}
                  fontSize={compact ? 64 : 132}
                  letterSpacing={-0.04}
                  color="#f4f4f5"
                  accentColor="#f4f4f5"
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
        </header>

        <div className="about-narrative">
          {t.about.narrative.map((paragraph, index) => (
            <div key={index} className="about-narrative__p">
              <ScrollReveal splitBy="words" effect="rise" enableBlur stagger={0.02} duration={0.85} baseOpacity={0.08}>
                {renderNarrative(paragraph, `p${index}`)}
              </ScrollReveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
