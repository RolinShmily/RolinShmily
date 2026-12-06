import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import { SectionBackground } from "../common/SectionBackground";
import { SpecularButton } from "../common/SpecularButton";
import { DeferredStage } from "../common/DeferredStage";
import GlassIcons, { type GlassIconsItem } from "../effects/GlassIcons/GlassIcons";
import AnimatedContent from "../effects/AnimatedContent/AnimatedContent";
import { SOCIAL_LINKS, socialBrand } from "../../data/socials";
import { useI18n } from "../../i18n/context";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useMediaQuery } from "../../hooks/useMediaQuery";

const WarpText = lazy(() => import("../effects/WarpText/WarpText"));
const RippleDistortion = lazy(() => import("../effects/RippleDistortion/RippleDistortion"));
const SlingButton = lazy(() => import("../effects/SlingButton/SlingButton"));

interface FooterProps {
  onOpenWeChat: (el?: HTMLElement) => void;
}

const SIGNATURE_TEXT = "RoL1n_SrP";
const OWNER_NAME = "RoL1n_SrP";

export const Footer: React.FC<FooterProps> = ({ onOpenWeChat }) => {
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  const wide = useMediaQuery("(min-width: 901px)");
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [backToTopMounted, setBackToTopMounted] = useState(false);

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const shouldShow = window.scrollY > window.innerHeight * 0.5;
      setShowBackToTop(shouldShow);
      if (shouldShow) setBackToTopMounted(true);
    };

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const socialItems = useMemo<GlassIconsItem[]>(
    () =>
      SOCIAL_LINKS.map((link): GlassIconsItem => {
        const label = t.socials[link.id] || link.label;
        const brand = socialBrand(link.id);
        const glyph = (
          <svg width="20" height="20" aria-hidden="true">
            <use href={link.iconHref} />
          </svg>
        );
        // Brand orb sits directly behind the glyph on the left: light
        // brand orbs (Heybox) use dark ink so the glyph stays crisp,
        // while the platform name on the dark glass stays bright white.
        const glyphColor = brand.color.toLowerCase() === "#ffffff" ? "#09090b" : "#ffffff";
        const base = {
          id: link.id,
          icon: glyph,
          label,
          color: brand.gradient,
          iconColor: glyphColor,
          className: `social-${link.id}`,
          width: wide ? 164 : 154,
        };

        if (link.action === "wechat") {
          // Pass the clicked element so the QR popover anchors here rather
          // than falling back to the Hero button far above.
          return { ...base, onClick: (e: React.MouseEvent<HTMLElement>) => onOpenWeChat(e.currentTarget) };
        }

        return { ...base, href: link.url, target: "_blank" };
      }),
    [onOpenWeChat, t.socials, wide]
  );

  const staticSignature = (
    <span className="signature signature--static" aria-hidden="true">
      {SIGNATURE_TEXT}
    </span>
  );

  return (
    <footer id="footer" className="snap-section section connect-section">
      <SectionBackground variant="spotlight" />

      {!wide && (
        <div className="footer-mobile-portrait" aria-hidden="true">
          <img
            src="/assets/avatars/avatar-back-sketch.webp"
            alt=""
            className="footer-mobile-portrait__img"
            loading="lazy"
            decoding="async"
          />
          <div className="footer-mobile-portrait__fade" />
        </div>
      )}

      {!reducedMotion && wide && (
        <DeferredStage className="footer-ripple" rootMargin="45% 0px" ariaHidden>
          <Suspense fallback={null}>
            <RippleDistortion
              src="/assets/avatars/avatar-back-sketch.webp"
              revealSrc="/assets/avatars/avatar-card.webp"
              /* Least-squares fit over 42 figure landmarks registering the
                 colour artwork onto the pencil sketch (3.6px mean residual in
                 1024 space). They are two independently generated drawings, so
                 this is the best global alignment available. */
              revealAffine={[0.99145, 0.00827, 4.31, 0.00327, 0.99067, -3.03]}
              grayscale={false}
              tintAmount={0}
              glint={0.45}
              brushSize={200}
              strength={0.05}
              swirl={0.35}
              rings={3}
              fade={3.8}
              trigger="both"
              quality="medium"
              focusY={0.9}
              className="footer-ripple__canvas"
            />
          </Suspense>
        </DeferredStage>
      )}

      {/* Flat contact: social plates -> get in touch -> signature. */}
      <div className="footer-connect">
        <AnimatedContent distance={24} scale={0.985} duration={0.74} delay={0} threshold={0.08} replay>
          <div className="footer-social-icons">
            <GlassIcons
              items={socialItems}
              size={wide ? 52 : 46}
              gap={wide ? 14 : 10}
              columns={4}
              plate="circle"
              plateAlign="left"
              roundness={0.56}
              refraction={0.85}
              dispersion={0.38}
              parallax={1}
              hover="track"
              labels="none"
              inlineLabels
              theme="dark"
              tint="#f4f4f5"
              tintOpacity={0.07}
              iconColor="#f4f4f5"
            />
          </div>
        </AnimatedContent>

        <AnimatedContent distance={20} duration={0.7} delay={110} threshold={0.08} replay className="footer-cta-anim">
          <div className="footer-cta-box">
            <SpecularButton
              href="mailto:contact@srprolin.com"
              variant="cta"
              className="footer-contact-cta"
              title={t.hero.actions.contact}
            >
              <span>{t.hero.actions.contact}</span>
              <span className="cta-mail-wrap">
                <svg width="18" height="18" aria-hidden="true">
                  <use href="#icon-mail" />
                </svg>
              </span>
            </SpecularButton>
          </div>
        </AnimatedContent>
      </div>

      {/* Handwritten signature below buttons (z-index: 2 above bottom scrim):
          desktop uses interactive React Bits WarpText with luminous highlight;
          mobile uses zero-WebGL static calligraphy so mobile never downloads ogl. */}
      {reducedMotion || !wide ? (
        <AnimatedContent distance={22} duration={0.78} delay={160} threshold={0.08} replay className="footer-brand-anim">
          <div className="footer-brand">
            <div className="signature-wrap">{staticSignature}</div>
          </div>
        </AnimatedContent>
      ) : (
        <div className="footer-brand">
          <DeferredStage className="signature-wrap" rootMargin="120% 0px">
            <Suspense fallback={staticSignature}>
              <WarpText
                className="signature"
                text={SIGNATURE_TEXT}
                color="#ffffff"
                fontFamily={'"Great Vibes", "Inter Variable", cursive'}
                fontWeight={400}
                warpStrength={0.08}
                warpScale={1.7}
                speed={0.55}
                pointerInfluence={0.42}
                pointerStrength={0.38}
                refraction={0.018}
                chromatic={0.35}
                ripple
                clickRipple
                idleDrift={0.2}
                lens="bulge"
                intro
              />
            </Suspense>
          </DeferredStage>
        </div>
      )}

      <div className="footer-inner">
        <AnimatedContent distance={14} duration={0.65} delay={210} threshold={0.05} replay>
          <p className="footer-text">
            Copyright &copy; 2024-2026{" "}
            <a href="https://github.com/RolinShmily" target="_blank" rel="noopener noreferrer">
              {OWNER_NAME}
            </a>
          </p>
        </AnimatedContent>
      </div>

      <div className={`back-to-top ${showBackToTop ? "visible" : ""}`} id="back-to-top" aria-hidden={!showBackToTop}>
        {backToTopMounted && (
          <Suspense fallback={null}>
            <SlingButton
              onSend={scrollToTop}
              ariaLabel="Back to top"
              size={52}
              armAt={46}
              maxPull={150}
              particles={10}
              spread={70}
              tapSends
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19V5" />
                <path d="M5 12l7-7 7 7" />
              </svg>
            </SlingButton>
          </Suspense>
        )}
      </div>
    </footer>
  );
};