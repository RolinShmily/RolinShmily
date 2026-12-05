import { I18nDictionary } from "../types";

export const en: I18nDictionary = {
  nav: {
    home: "Home",
    about: "About",
    moments: "Moments",
    gallery: "Moments",
    works: "Works",
    connect: "Contact",
    blog: "Blog",
    resume: "Resume",
    source: "Source",
    menu: "Menu",
    close: "Close",
  },
  hero: {
    terminalUser: "user@srprolin",
    terminalCmd: "whoami",
    terminalOutput: "RoL1n_SrP",
    avatarAlt: "RoL1n halftone portrait",
    roles: ["#DevOps", "#Gamer", "#Guitarist"],
    quote: '"Entities should not be multiplied unnecessarily."',
    actions: {
      about: "About",
      works: "Works",
      contact: "Get in touch",
    },
  },
  about: {
    title: "About",
    narrative: [
      "Hey, I'm RoL1n — an electronic info undergrad. I spend most of my time across {{windows}} and {{linux}}, always leaning into open source and the open-web world. I regularly reach for {{typescript}} and {{python}} (and {{piKit}}, an agent helper kit I keep sharpening), just trying to understand computers and everything built on top of them.",
      "When I step away from code, my downtime is pretty simple: writing tech notes and thoughts over on {{blog}}, strumming the guitar on {{guitar}}, clicking heads in {{cs2}}, or just chilling in {{minecraft}}. I like small tools, clean configs, and the quiet loop of making something a little better than yesterday.",
      "Right now, I'm mostly keeping my head down to prepare for postgraduate entrance exams — tackling this next milestone while steadily building things I genuinely care about.",
    ],
    linkLabels: {
      windows: "Windows",
      linux: "Linux",
      typescript: "TypeScript",
      python: "Python",
      piKit: "pi-kit",
      blog: "SrP-BloG",
      guitar: "Guitar",
      cs2: "CS2",
      minecraft: "Minecraft",
    },
  },
  moments: {
    title: "Moments",
    subtitle: "Fragments of life beyond the terminal — frames collected along the way.",
  },
  gallery: {
    title: "Moments",
    previous: "Previous photo",
    next: "Next photo",
    close: "Close",
    open: "Open photo",
  },
  works: {
    title: "Works",
    subtitle: "Open-source tools, desktop apps, personal infrastructure & side projects built along the way.",
    visit: "Visit Project",
    scrollHint: "Scroll to explore",
    projects: {
      "pi-kit": {
        title: "pi-kit",
        description: "Selectable extensions, prompt templates & skills for Pi Coding Agent (@rol1n/pi-kit)",
      },
      "srp-blog": {
        title: "SrP-BloG",
        description: "Personal tech blog with hands-on guides across Linux, DevOps, networking & web dev",
      },
      "srp-cfg": {
        title: "SrP-CFG_ForCS2",
        description: "Modular CS2 CFG suite, Windows Qt 6 workbench & searchable console reference",
      },
      "sekiro-mod-manager": {
        title: "Sekiro Mod Manager",
        description: "Zero-copy NTFS mod deployment, conflict resolution & portable mod packs for Sekiro",
      },
      "imgroll": {
        title: "imgroll",
        description: "Serverless random image API & adaptive waterfall gallery on Cloudflare Workers",
      },
      "porter-workflow": {
        title: "porter-workflow",
        description: "Plan-first video localization: local/API ASR, key-free/LLM translation & FFmpeg hardsub",
      },
      "wsbridge-mcp": {
        title: "wsbridge-mcp",
        description: "Single-binary Go MCP bridge with OAuth 2.1, os.Root sandbox & tunnel for AI clients",
      },
      "md2wechat": {
        title: "md2wechat",
        description: "Format Git Markdown posts with 28 WeChat-safe themes & incremental Draft Box sync",
      },
      "dotfiles": {
        title: "SrP-Dotfiles",
        description: "Cross-platform dotfiles & zero-dependency Python installer with CN mirrors",
      },
      "herdr-sftp": {
        title: "herdr-sftp",
        description: "hc-aware SFTP/SCP right-panel mod for Herdr Desktop with drag-and-drop & inline chmod",
      },
      "agent-skills": {
        title: "agent-skills",
        description: "Agent-agnostic collection of reusable procedural SOP skills for AI coding agents",
      },
    },
  },
  socials: {
    wechat: "WeChat",
    github: "GitHub",
    steam: "Steam",
    douyin: "DouYin",
    bilibili: "Bilibili",
    x: "X",
    afdian: "Afdian",
    xiaoheihe: "Heybox",
  },
  wechat: {
    scanHint: "scan to follow",
  },
  footer: {
    copyright: "Copyright © 2024-2026 RoL1n_SrP",
    source: "Source",
    signatureLabel: "Signature",
  },
};
