import type { AboutLinkKey } from "../i18n/types";

export interface AboutLinkDef {
  id: AboutLinkKey;
  href: string;
  title: string;
}

/**
 * Inline links woven into About's narrative paragraphs.
 *
 * The new design drops brand theme colours entirely (antfu.me style): links are
 * neutral "icon + label" hyperlinks. The ordering here is only a fallback for
 * any paragraph that doesn't cite a link; the narrative tokens `{{id}}` decide
 * where each link lands.
 */
export const ABOUT_LINKS: Record<AboutLinkKey, AboutLinkDef> = {
  windows: {
    id: "windows",
    href: "https://www.microsoft.com/windows",
    title: "Windows",
  },
  linux: {
    id: "linux",
    href: "https://www.kernel.org/",
    title: "Linux",
  },
  typescript: {
    id: "typescript",
    href: "https://www.typescriptlang.org/",
    title: "TypeScript",
  },
  python: {
    id: "python",
    href: "https://www.python.org/",
    title: "Python",
  },
  piKit: {
    id: "piKit",
    href: "https://github.com/RolinShmily/pi-kit",
    title: "pi-kit on GitHub",
  },
  blog: {
    id: "blog",
    href: "https://blog.srprolin.com",
    title: "SrP-BloG",
  },
  guitar: {
    id: "guitar",
    href: "https://www.bilibili.com/video/BV1kzwpeaE4h",
    title: "Guitar on Bilibili",
  },
  cs2: {
    id: "cs2",
    href: "https://www.bilibili.com/video/BV1UMB6BXEYj",
    title: "CS2 Highlights on Bilibili",
  },
  minecraft: {
    id: "minecraft",
    href: "https://www.bilibili.com/video/BV14xtAzgEiQ",
    title: "Minecraft on Bilibili",
  },
};