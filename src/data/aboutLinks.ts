import type { AboutLinkKey } from "../i18n/types";

export interface AboutLinkDef {
  id: AboutLinkKey;
  href: string;
  title: string;
  /** Original full-colour brand icon from assets/icons/about. */
  icon: string;
  /** Brand colour for the label and the always-on underline. */
  color: string;
}

/**
 * Inline links woven into About's narrative paragraphs.
 *
 * Each link carries its original brand colour and full-colour icon asset, with
 * a plain underline — no tinted background or inset ring. The ordering here is
 * only a fallback for any paragraph that doesn't cite a link; the narrative
 * tokens `{{id}}` decide where each link lands.
 */
export const ABOUT_LINKS: Record<AboutLinkKey, AboutLinkDef> = {
  windows: {
    id: "windows",
    href: "https://www.microsoft.com/windows",
    title: "Windows",
    icon: "/assets/icons/about/windows.svg",
    color: "#38bdf8",
  },
  linux: {
    id: "linux",
    href: "https://www.kernel.org/",
    title: "Linux",
    icon: "/assets/icons/about/linux.svg",
    color: "#fbbf24",
  },
  typescript: {
    id: "typescript",
    href: "https://www.typescriptlang.org/",
    title: "TypeScript",
    icon: "/assets/icons/about/typescript.svg",
    color: "#60a5fa",
  },
  python: {
    id: "python",
    href: "https://www.python.org/",
    title: "Python",
    icon: "/assets/icons/about/python.svg",
    color: "#fde047",
  },
  piKit: {
    id: "piKit",
    href: "https://github.com/RolinShmily/pi-kit",
    title: "pi-coding-agent (pi-kit on GitHub)",
    icon: "/assets/icons/about/pi-coding-agent.svg",
    color: "#c4b5fd",
  },
  blog: {
    id: "blog",
    href: "https://blog.srprolin.com",
    title: "SrP-BloG",
    icon: "/assets/icons/about/srp-blog.png",
    color: "#22d3ee",
  },
  guitar: {
    id: "guitar",
    href: "https://www.bilibili.com/video/BV1kzwpeaE4h",
    title: "Guitar on Bilibili",
    icon: "/assets/icons/about/guitar.svg",
    color: "#f5c451",
  },
  cs2: {
    id: "cs2",
    href: "https://www.bilibili.com/video/BV1UMB6BXEYj",
    title: "CS2 Highlights on Bilibili",
    icon: "/assets/icons/about/cs2.svg",
    color: "#fb923c",
  },
  minecraft: {
    id: "minecraft",
    href: "https://www.bilibili.com/video/BV14xtAzgEiQ",
    title: "Minecraft on Bilibili",
    icon: "/assets/icons/about/minecraft.svg",
    color: "#4ade80",
  },
};
