import React from "react";
import { Hero } from "../components/Hero";
import { About } from "../components/About";

interface HomePageProps {
  onOpenWeChat: (el: HTMLElement) => void;
  avatarInk: boolean;
  onAvatarSideChange: (side: "front" | "back") => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onOpenWeChat,
  avatarInk,
  onAvatarSideChange,
}) => {
  return (
    <>
      <Hero
        onOpenWeChat={onOpenWeChat}
        avatarInk={avatarInk}
        onAvatarSideChange={onAvatarSideChange}
      />
      <About />
    </>
  );
};
