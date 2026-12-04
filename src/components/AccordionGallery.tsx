import React, { useEffect, useState, useCallback, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { GALLERY_ITEMS, type GalleryItemData } from "../data/gallery";
import { useI18n } from "../i18n/context";
import { useScrollLock } from "../hooks/useScrollLock";

export interface AccordionGalleryProps {
  items?: GalleryItemData[];
  defaultIndex?: number;
  height?: number | string;
  expandRatio?: number;
  tilt?: number;
  parallax?: number;
  className?: string;
}

/**
 * AccordionGallery — Inspired by React Bits AccordionGallery.
 *
 * Expanding perspective panels with subtle 3D Y-tilt on inactive frames,
 * inner image parallax drift, grayscale-to-color reveal, and a clean lightbox
 * when clicking the currently expanded photo. Pure CSS transitions (zero GSAP).
 */
export const AccordionGallery: React.FC<AccordionGalleryProps> = ({
  items = GALLERY_ITEMS,
  defaultIndex = 1,
  height = 380,
  expandRatio = 0.5,
  tilt = 7,
  parallax = 0.48,
  className = "",
}) => {
  const { locale, t } = useI18n();
  const count = items.length;
  const [active, setActive] = useState(Math.min(Math.max(defaultIndex, 0), Math.max(count - 1, 0)));
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const r = Math.min(Math.max(expandRatio, 0.25), 0.82);
  const activeGrow = count > 1 ? (r * (count - 1)) / (1 - r) : 1;

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  useScrollLock(lightboxIndex !== null);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowRight") setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % count));
      else if (e.key === "ArrowLeft") setLightboxIndex((prev) => (prev === null ? null : (prev - 1 + count) % count));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex, count, closeLightbox]);

  const handleKeyDown = (index: number, e: KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      setActive((index + 1) % count);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((index - 1 + count) % count);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (index === active) setLightboxIndex(index);
      else setActive(index);
    }
  };

  const handleClick = (index: number) => {
    if (index === active) {
      setLightboxIndex(index);
    } else {
      setActive(index);
    }
  };

  const lightboxItem = lightboxIndex !== null ? items[lightboxIndex] : null;

  return (
    <div id="gallery" className={`gallery-block reveal${className ? ` ${className}` : ""}`}>
      <div
        className="accordion-gallery"
        style={{ "--ag-height": typeof height === "number" ? `${height}px` : height } as CSSProperties}
        role="list"
        aria-label={t.gallery.title}
      >
        {items.map((item, i) => {
          const isActive = i === active;
          const rotY = isActive ? 0 : i < active ? tilt : -tilt;
          const drift = Math.max(-1.5, Math.min(1.5, active - i));
          const shiftPct = isActive ? 0 : drift * parallax * 7;
          const label = item.label[locale];
          const caption = item.caption[locale];

          return (
            <div
              key={item.id}
              className={`ag-panel${isActive ? " ag-panel--active" : ""}`}
              style={{
                flexGrow: isActive ? activeGrow : 1,
                transform: `rotateY(${rotY}deg)`,
              }}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => handleClick(i)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              role="listitem"
              tabIndex={0}
              aria-current={isActive ? "true" : undefined}
              aria-label={label}
            >
              <span className="ag-panel__frame">
                <span
                  className="ag-panel__media"
                  style={{
                    transform: `translate3d(${shiftPct.toFixed(2)}%, 0, 0) scale(${isActive ? 1.02 : 1.12})`,
                  }}
                >
                  <img src={item.image} alt={label} loading="lazy" draggable={false} />
                </span>
                <span className="ag-panel__overlay" aria-hidden="true" />
              </span>

              <span className="ag-panel__label">
                <span className="ag-panel__bar" aria-hidden="true" />
                <span className="ag-panel__meta">
                  <span className="ag-panel__text">{label}</span>
                  <span className="ag-panel__caption">{caption}</span>
                </span>
              </span>
            </div>
          );
        })}
      </div>

      {lightboxItem &&
        lightboxIndex !== null &&
        createPortal(
          <div
            className="ag-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={lightboxItem.label[locale]}
            onClick={closeLightbox}
          >
            <div className="ag-lightbox__dialog" onClick={(e) => e.stopPropagation()}>
              <img
                src={lightboxItem.image}
                alt={lightboxItem.label[locale]}
                className="ag-lightbox__img"
              />
              <div className="ag-lightbox__bar">
                <div>
                  <div className="ag-lightbox__title">{lightboxItem.label[locale]}</div>
                  <div className="ag-lightbox__sub">{lightboxItem.caption[locale]}</div>
                </div>
                <div className="ag-lightbox__controls">
                  <button
                    type="button"
                    className="ag-lightbox__btn"
                    onClick={() => setLightboxIndex((lightboxIndex - 1 + count) % count)}
                    aria-label={t.gallery.previous}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className="ag-lightbox__btn"
                    onClick={() => setLightboxIndex((lightboxIndex + 1) % count)}
                    aria-label={t.gallery.next}
                  >
                    →
                  </button>
                  <button
                    type="button"
                    className="ag-lightbox__btn"
                    onClick={closeLightbox}
                    aria-label={t.gallery.close}
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default AccordionGallery;
