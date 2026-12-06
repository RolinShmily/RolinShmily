import React from "react";
import { Hero } from "../components/sections/Hero";
import { About } from "../components/sections/About";
import { Works } from "../components/sections/Works";

interface HomePageProps {
  onOpenWeChat: (el: HTMLElement) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onOpenWeChat }) => {
  return (
    <>
      <Hero onOpenWeChat={onOpenWeChat} />
      <About />
      <Works />
    </>
  );
};
