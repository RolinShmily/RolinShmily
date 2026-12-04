import React, { useEffect, useState, useCallback, useRef } from "react";
import { SOCIAL_LINKS } from "../data/socials";
import { useI18n } from "../i18n/context";
import { useScrollLock } from "../hooks/useScrollLock";

export interface StaggeredMenuNavItem {
  id: string;
  label: string;
  href: string;
  external?: boolean;
}

export interface StaggeredMenuProps {
  items: StaggeredMenuNavItem[];
  activeSection: string;
  onSelectInternal: (sectionId: string) => void;
  onOpenWeChat: (el?: HTMLElement) => void;
}

/**
 * StaggeredMenu — Pure-CSS (zero GSAP) port of React Bits StaggeredMenu.
 *
 * Two tinted staggered pre-layers sweep ahead of the full-height drawer with
 * masked upward item reveals, a rotating + → × trigger and a rolling
 * Menu/Close label. Used at every breakpoint; on desktop the brand chip is
 * hidden (the left rail already carries the identity).
 */
export const StaggeredMenu: React.FC<StaggeredMenuProps> = ({
  items,
  activeSection,
  onSelectInternal,
  onOpenWeChat,
}) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLElement | null>(null);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  const closeMenu = useCallback(() => setOpen(false), []);
  const toggleMenu = useCallback(() => setOpen((prev) => !prev), []);

  useEffect(() => {
    if (!open) {
      // Return focus to the trigger after a keyboard/pointer close.
      if (wasOpenRef.current) toggleBtnRef.current?.focus();
      wasOpenRef.current = false;
      return undefined;
    }
    wasOpenRef.current = true;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    window.addEventListener("keydown", onKey);

    // Move focus into the drawer once it is visible.
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        const first = panelRef.current?.querySelector<HTMLElement>(".sm-panel-item");
        first?.focus();
      });
    });

    return () => {
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(raf);
    };
  }, [open, closeMenu]);

  useScrollLock(open);

  const prelayerColors = ["#1c1c23", "#f75c7e"];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, item: StaggeredMenuNavItem) => {
    if (!item.external) {
      e.preventDefault();
      closeMenu();
      requestAnimationFrame(() => {
        onSelectInternal(item.id);
      });
    } else {
      closeMenu();
    }
  };

  return (
    <div className="staggered-menu-wrapper" data-open={open || undefined}>
      {/* Click-outside backdrop */}
      <div
        className="sm-backdrop"
        aria-hidden="true"
        onClick={closeMenu}
      />

      {/* Staggered tinted pre-layers */}
      <div className="sm-prelayers" aria-hidden="true">
        {prelayerColors.map((bg, idx) => (
          <div
            key={idx}
            className="sm-prelayer"
            style={{ background: bg, ["--sm-layer-i" as string]: idx }}
          />
        ))}
      </div>

      {/* Fixed minimal mobile top bar */}
      <header className="staggered-menu-header" aria-label="Site menu">
        <a
          href="#hero"
          className="sm-brand"
          onClick={(e) => {
            e.preventDefault();
            closeMenu();
            onSelectInternal("hero");
          }}
        >
          <img src="/assets/avatars/avatar-profile.png" alt="RoL1n_SrP" className="sm-brand-avatar" />
          <span className="sm-brand-name">RoL1n</span>
        </a>

        <div className="sm-header-actions">
          <button
            ref={toggleBtnRef}
            type="button"
            className="sm-toggle"
            aria-label={open ? t.nav.close : t.nav.menu}
            aria-expanded={open}
            aria-controls="staggered-menu-panel"
            onClick={toggleMenu}
          >
            <span className="sm-toggle-textWrap" aria-hidden="true">
              <span className="sm-toggle-textInner">
                <span className="sm-toggle-line">{t.nav.menu}</span>
                <span className="sm-toggle-line">{t.nav.close}</span>
              </span>
            </span>
            <span className="sm-icon" aria-hidden="true">
              <span className="sm-icon-line" />
              <span className="sm-icon-line sm-icon-line-v" />
            </span>
          </button>
        </div>
      </header>

      {/* Slide-in Staggered Menu Drawer */}
      <aside
        id="staggered-menu-panel"
        ref={panelRef}
        className="staggered-menu-panel"
        aria-hidden={!open}
      >
        <div className="sm-panel-inner">
          <ul className="sm-panel-list" role="list">
            {items.map((item, idx) => {
              const isActive = !item.external && activeSection === item.id;
              return (
                <li
                  key={item.id}
                  className="sm-panel-itemWrap"
                  style={{ ["--sm-idx" as string]: idx }}
                >
                  <a
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    className={`sm-panel-item${isActive ? " is-active" : ""}`}
                    onClick={(e) => handleNavClick(e, item)}
                    tabIndex={open ? 0 : -1}
                  >
                    <span className="sm-panel-itemLabel">
                      {item.label}
                      {item.external && (
                        <svg className="sm-panel-ext" width="16" height="16" strokeWidth="2.2" aria-hidden="true">
                          <use href="#icon-arrow-out" />
                        </svg>
                      )}
                    </span>
                    <span className="sm-panel-num" aria-hidden="true">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="sm-socials">
            <ul className="sm-socials-list" role="list">
              {SOCIAL_LINKS.slice(0, 6).map((s, idx) => {
                const label = t.socials[s.id] || s.label;
                if (s.action === "wechat") {
                  return (
                    <li key={s.id} style={{ ["--sm-s-idx" as string]: idx }}>
                      <button
                        type="button"
                        className="sm-socials-link"
                        tabIndex={open ? 0 : -1}
                        onClick={() => {
                          closeMenu();
                          requestAnimationFrame(() => onOpenWeChat());
                        }}
                      >
                        {label}
                      </button>
                    </li>
                  );
                }
                return (
                  <li key={s.id} style={{ ["--sm-s-idx" as string]: idx }}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sm-socials-link"
                      tabIndex={open ? 0 : -1}
                      onClick={closeMenu}
                    >
                      {label}
                    </a>
                  </li>
                );
              })}
              <li style={{ ["--sm-s-idx" as string]: 6 }}>
                <a
                  href="https://github.com/RolinShmily/RolinShmily"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sm-socials-link sm-socials-source"
                  tabIndex={open ? 0 : -1}
                  onClick={closeMenu}
                >
                  {t.nav.source} ↗
                </a>
              </li>
            </ul>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default StaggeredMenu;
