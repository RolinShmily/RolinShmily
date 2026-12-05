import React, { Suspense, lazy, useState, useEffect } from "react";
import { SectionBackground } from "./SectionBackground";
import { SpecularButton } from "./SpecularButton";
import { DeferredStage } from "./DeferredStage";
import GlassIcons, { type GlassIconsItem } from "./GlassIcons/GlassIcons";
import SlingButton from "./SlingButton/SlingButton";
import { SOCIAL_LINKS, socialBrand } from "../data/socials";
import { useI18n } from "../i18n/context";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useMediaQuery } from "../hooks/useMediaQuery";

const WarpText = lazy(() => import("./WarpText/WarpText"));
const RippleDistortion = lazy(() => import("./RippleDistortion/RippleDistortion"));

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

  useEffect(() => {
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;

      requestAnimationFrame(() => {
        setShowBackToTop(window.scrollY > window.innerHeight * 0.5);
        ticking = false;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const staticSignature = (
    <span className="signature signature--static" aria-hidden="true">
      {SIGNATURE_TEXT}
    </span>
  );

  return (
    <footer id="footer" className="snap-section section connect-section">
      <SectionBackground variant="spotlight" />

      {!reducedMotion && wide && (
        <DeferredStage className="footer-ripple">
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
              glint={0.5}
              brushSize={180}
              strength={0.16}
              swirl={0.8}
              rings={4}
              trigger="both"
              quality="medium"
              focusY={0.9}
              className="footer-ripple__canvas"
            />
          </Suspense>
        </DeferredStage>
      )}

      {/* Flat contact: social plates -> get in touch -> signature. */}
      <div className="footer-connect reveal">
        <div className="footer-social-icons">
          <GlassIcons
            items={SOCIAL_LINKS.map((link): GlassIconsItem => {
              const label = t.socials[link.id] || link.label;
              const brand = socialBrand(link.id);
              const glyph = (
                <svg width="21" height="21" aria-hidden="true">
                  <use href={link.iconHref} />
                </svg>
              );
              // A white plate needs a dark glyph; every other brand plate keeps
              // the light default ink (same rule as the Hero row).
              const glyphColor = brand.color.toLowerCase() === "#ffffff" ? "#09090b" : undefined;
              const base = {
                id: link.id,
                icon: glyph,
                label,
                color: brand.gradient,
                iconColor: glyphColor,
                className: `social-${link.id}`,
                // Wide plate: brand icon + platform name sit side by side
                // inside one glass rectangle (round 9).
                width: 168,
              };

              if (link.action === "wechat") {
                // Pass the clicked element so the QR popover anchors here rather
                // than falling back to the Hero button far above.
                return { ...base, onClick: (e: React.MouseEvent<HTMLElement>) => onOpenWeChat(e.currentTarget) };
              }

              return { ...base, href: link.url, target: "_blank" };
            })}
            size={56}
            gap={16}
            columns={4}
            plate="circle"
            roundness={0.42}
            spread={0.18}
            hover="float"
            labels="none"
            inlineLabels
            theme="dark"
            tint="#f4f4f5"
            tintOpacity={0.07}
            iconColor="#f4f4f5"
          />
        </div>

        <div className="footer-cta-box reveal" data-reveal-delay="120">
          <SpecularButton
            href="mailto:contact@srprolin.com"
            variant="cta"
            className="footer-contact-cta"
            title={t.hero.actions.contact}
            trackPointer
          >
            <span>{t.hero.actions.contact}</span>
            <span className="cta-mail-wrap">
              <svg width="18" height="18" fill="none" aria-hidden="true">
                <use href="#icon-mail" />
              </svg>
            </span>
          </SpecularButton>
        </div>
      </div>

      {/* Handwritten signature rendered as a WebGL warp field, loaded lazily. */}
      <div className="footer-brand">
        {reducedMotion ? (
          staticSignature
        ) : (
          <DeferredStage className="signature-wrap">
            <Suspense fallback={staticSignature}>
              <WarpText
                className="signature"
                text={SIGNATURE_TEXT}
                color="#f4f4f5"
                fontFamily={'"Great Vibes", "Inter Variable", cursive'}
                fontWeight={400}
                warpStrength={0.06}
                warpScale={1.6}
                speed={0.45}
                pointerInfluence={0.4}
                pointerStrength={0.35}
                refraction={0.02}
                chromatic={0.12}
                ripple
                clickRipple
                idleDrift={0.18}
                lens="bulge"
                intro
              />
            </Suspense>
          </DeferredStage>
        )}
      </div>

      <div className="footer-inner">
        <p className="footer-text reveal">
          Copyright &copy; 2024-2026{" "}
          <a href="https://github.com/RolinShmily" target="_blank" rel="noopener noreferrer">
            {OWNER_NAME}
          </a>{" "}
          &middot;{" "}
          <a href="https://github.com/RolinShmily/RolinShmily" target="_blank" rel="noopener noreferrer">
            {t.footer.source}
          </a>
        </p>
      </div>

      <div className={`back-to-top ${showBackToTop ? "visible" : ""}`} id="back-to-top" aria-hidden={!showBackToTop}>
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
      </div>
    </footer>
  );
};