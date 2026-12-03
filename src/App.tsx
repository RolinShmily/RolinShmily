import React, { useEffect, useState, useCallback } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { SvgSprite } from "./components/SvgSprite";
import { BackgroundEffects } from "./components/BackgroundEffects";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { WeChatPopover } from "./components/WeChatPopover";
import { InkReveal } from "./components/InkReveal";
import { useScrollReveal } from "./hooks/useScrollReveal";
import { useI18n } from "./i18n/context";
import { HomePage } from "./pages/HomePage";
import { WorksPage } from "./pages/WorksPage";

interface SiteLayoutProps {
  onOpenWeChat: (el?: HTMLElement) => void;
  wechatAnchor: HTMLElement | null;
  onCloseWeChat: () => void;
  inkTarget: boolean;
  onThemeApplied: (isInk: boolean) => void;
}

const SiteLayout: React.FC<SiteLayoutProps> = ({
  onOpenWeChat,
  wechatAnchor,
  onCloseWeChat,
  inkTarget,
  onThemeApplied,
}) => {
  const { t } = useI18n();
  const location = useLocation();

  useScrollReveal(location.pathname);

  useEffect(() => {
    onCloseWeChat();
  }, [location.pathname, onCloseWeChat]);

  useEffect(() => {
    if (location.pathname === "/works") {
      document.title = `${t.works.title} · RoL1n_SrP`;
    } else {
      document.title = "RoL1n_SrP";
    }
  }, [location.pathname, t.works.title]);

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      const raf = requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      });
      return () => cancelAnimationFrame(raf);
    }

    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname, location.hash]);

  return (
    <>
      <SvgSprite />
      <BackgroundEffects />
      <Navbar />
      <main className="page-main">
        <Outlet />
      </main>
      {/* Persistent bottom shell from the social showcase downwards across all routes */}
      <Footer onOpenWeChat={onOpenWeChat} />
      <WeChatPopover anchorEl={wechatAnchor} onClose={onCloseWeChat} />
      <InkReveal active={inkTarget} onThemeApplied={onThemeApplied} />
    </>
  );
};

export const App: React.FC = () => {
  const [wechatAnchor, setWechatAnchor] = useState<HTMLElement | null>(null);
  const [inkTarget, setInkTarget] = useState(false);
  const [inkTheme, setInkTheme] = useState(false);

  const handleCloseWeChat = useCallback(() => {
    setWechatAnchor(null);
  }, []);

  const handleOpenWeChat = useCallback((el?: HTMLElement) => {
    const target =
      el ||
      (document.querySelector(".hero-social-row .social-wechat") as HTMLElement | null) ||
      (document.querySelector(".footer-social-tags .social-wechat") as HTMLElement | null);
    if (!target) return;
    setWechatAnchor((prev) => (prev === target ? null : target));
  }, []);

  const handleAvatarSideChange = useCallback((side: "front" | "back") => {
    setInkTarget(side === "back");
  }, []);

  // The palette flips under the fog at peak density, so no element is ever
  // caught mid-way between the dark and ink themes.
  useEffect(() => {
    document.documentElement.classList.toggle("ink-mode", inkTheme);
  }, [inkTheme]);

  return (
    <Routes>
      <Route
        element={
          <SiteLayout
            onOpenWeChat={handleOpenWeChat}
            wechatAnchor={wechatAnchor}
            onCloseWeChat={handleCloseWeChat}
            inkTarget={inkTarget}
            onThemeApplied={setInkTheme}
          />
        }
      >
        <Route
          path="/"
          element={
            <HomePage
              onOpenWeChat={handleOpenWeChat}
              avatarInk={inkTheme}
              onAvatarSideChange={handleAvatarSideChange}
            />
          }
        />
        <Route path="/works" element={<WorksPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export default App;
