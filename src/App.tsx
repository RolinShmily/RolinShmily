import React, { useEffect, useState, useCallback } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { SvgSprite } from "./components/SvgSprite";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { ScrollFX } from "./components/ScrollFX";
import { WeChatPopover } from "./components/WeChatPopover";
import { useScrollReveal } from "./hooks/useScrollReveal";
import { resolveSectionId, scrollToSection } from "./utils/scroll";
import { HomePage } from "./pages/HomePage";

interface SiteLayoutProps {
  onOpenWeChat: (el?: HTMLElement) => void;
  wechatAnchor: HTMLElement | null;
  onCloseWeChat: () => void;
}

const SiteLayout: React.FC<SiteLayoutProps> = ({ onOpenWeChat, wechatAnchor, onCloseWeChat }) => {
  const location = useLocation();

  useScrollReveal(location.pathname);

  useEffect(() => {
    onCloseWeChat();
  }, [location.pathname, onCloseWeChat]);

  useEffect(() => {
    document.title = "RoL1n_SrP";
  }, []);

  useEffect(() => {
    if (location.hash) {
      const id = resolveSectionId(location.hash.slice(1));
      const raf = requestAnimationFrame(() => {
        scrollToSection(id);
      });
      return () => cancelAnimationFrame(raf);
    }

    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname, location.hash]);

  return (
    <>
      <SvgSprite />
      <Navbar onOpenWeChat={onOpenWeChat} />
      <main className="page-main">
        <Outlet />
      </main>
      <Footer onOpenWeChat={onOpenWeChat} />
      <ScrollFX />
      <WeChatPopover anchorEl={wechatAnchor} onClose={onCloseWeChat} />
    </>
  );
};

export const App: React.FC = () => {
  const [wechatAnchor, setWechatAnchor] = useState<HTMLElement | null>(null);

  const handleCloseWeChat = useCallback(() => {
    setWechatAnchor(null);
  }, []);

  const handleOpenWeChat = useCallback((el?: HTMLElement) => {
    const target =
      el ||
      (document.querySelector(".hero-social-row .social-wechat") as HTMLElement | null) ||
      (document.querySelector(".footer-social-icons .social-wechat") as HTMLElement | null);
    if (!target) return;
    setWechatAnchor((prev) => (prev === target ? null : target));
  }, []);

  return (
    <Routes>
      <Route
        element={
          <SiteLayout onOpenWeChat={handleOpenWeChat} wechatAnchor={wechatAnchor} onCloseWeChat={handleCloseWeChat} />
        }
      >
        <Route path="/" element={<HomePage onOpenWeChat={handleOpenWeChat} />} />
        <Route path="/works" element={<Navigate to="/#works" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export default App;
