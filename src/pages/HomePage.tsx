import React from "react";
import { Hero } from "../components/Hero";
import { About } from "../components/About";
import { Works } from "../components/Works";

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
