import React, { useMemo, useCallback } from "react";
import { useI18n } from "../../i18n/context";
import { useActiveSection } from "../../hooks/useActiveSection";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { scrollToSection } from "../../utils/scroll";
import { OptionWheel, type OptionWheelEntry } from "./OptionWheel";
import { StaggeredMenu, type StaggeredMenuNavItem } from "./StaggeredMenu";

interface NavbarProps {
  onOpenWeChat: (el?: HTMLElement) => void;
}

const SECTION_IDS = ["hero", "about", "works", "footer"] as const;

const BLOG_URL = "https://blog.srprolin.com";
const SOURCE_URL = "https://github.com/RolinShmily/RolinShmily";

export const Navbar: React.FC<NavbarProps> = ({ onOpenWeChat }) => {
  const { t } = useI18n();
  const desktop = useMediaQuery("(min-width: 1180px)");
  const activeSection = useActiveSection(SECTION_IDS);

  // The resume page still ships in public/resume.html and stays reachable at
  // /resume — it is just no longer surfaced in the navigation.
  const navItems = useMemo<StaggeredMenuNavItem[]>(
    () => [
      { id: "hero", label: t.nav.home, href: "#hero" },
      { id: "about", label: t.nav.about, href: "#about" },
      { id: "works", label: t.nav.works, href: "#works" },
      { id: "footer", label: t.nav.connect, href: "#footer" },
      { id: "blog", label: t.nav.blog, href: BLOG_URL, external: true },
      { id: "source", label: t.nav.source, href: SOURCE_URL, external: true },
    ],
    [t.nav]
  );

  const wheelItems = useMemo<OptionWheelEntry[]>(
    () => navItems.map((it) => ({ id: it.id, label: it.label, external: it.external })),
    [navItems]
  );

  const activeIndex = useMemo(() => {
    const idx = SECTION_IDS.indexOf(activeSection as (typeof SECTION_IDS)[number]);
    return idx >= 0 ? idx : 0;
  }, [activeSection]);

  const openExternal = useCallback((id: string) => {
    if (id === "blog") {
      window.open(BLOG_URL, "_blank", "noopener,noreferrer");
      return true;
    }
    if (id === "source") {
      window.open(SOURCE_URL, "_blank", "noopener,noreferrer");
      return true;
    }
    return false;
  }, []);

  const handleWheelSelect = useCallback(
    (_index: number, entry: OptionWheelEntry) => {
      if (openExternal(entry.id)) return;
      scrollToSection(entry.id);
    },
    [openExternal]
  );

  return (
    <>
      {desktop && (
        <>
          {/* Desktop: left curved OptionWheel rail (only desktop rail) */}
          <aside className="desktop-wheel-rail" aria-label="Site navigation">
            <OptionWheel
              items={wheelItems}
              activeIndex={activeIndex}
              onSelect={handleWheelSelect}
              textColor="#6c6c78"
              activeColor="#f4f4f5"
              accentColor="#f4f4f5"
              side="left"
              fontSize={0.86}
              spacing={2.15}
              curve={1.15}
              tilt={8.0}
              blur={0.34}
              fade={0.16}
              minOpacity={0.36}
              inset={28}
            />
          </aside>
        </>
      )}

      {!desktop && (
        <div className="site-staggered-nav">
          <StaggeredMenu
            items={navItems}
            activeSection={activeSection}
            onSelectInternal={scrollToSection}
            onOpenWeChat={onOpenWeChat}
          />
        </div>
      )}
    </>
  );
};
