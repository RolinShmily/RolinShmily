import React from "react";
import { AccordionGallery } from "./AccordionGallery";
import { SectionBackground } from "./SectionBackground";
import { useI18n } from "../i18n/context";

export const Moments: React.FC = () => {
  const { t } = useI18n();

  return (
    <section id="moments" className="snap-section section moments-section">
      <SectionBackground variant="letter-glitch" />
      <div className="section-frame moments-frame">
        <header className="moments-header reveal">
          <h2 className="section-title moments-title">{t.moments.title}</h2>
          <p className="moments-subtitle">{t.moments.subtitle}</p>
        </header>
        <div className="moments-gallery reveal">
          <AccordionGallery height="min(52svh, 460px)" />
        </div>
      </div>
    </section>
  );
};
