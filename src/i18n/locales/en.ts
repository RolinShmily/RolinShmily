import { I18nDictionary } from "../types";

export const en: I18nDictionary = {
  nav: {
    home: "Home",
    about: "About",
    works: "Works",
    source: "Source",
    langToggle: "Switch to Chinese",
  },
  hero: {
    terminalUser: "user@srprolin",
    terminalCmd: "whoami",
    terminalOutput: "RoL1n_SrP",
    roles: ["#DevOps", "#Gamer", "#Guitarist"],
    quote: '"Entities should not be multiplied unnecessarily."',
    actions: {
      about: "About",
      works: "Works",
      contact: "Get in touch",
    },
  },
  about: {
    title: "About Me",
    p1_pre: "👋 Hey, I'm RoL1n — an electronic info undergrad. I spend most of my time on ",
    p1_win: "Windows",
    p1_os_sep: " + ",
    p1_linux: "Linux",
    p1_mid1: ", always leaning into open source and the open-web world. I frequently use ",
    p1_ts: "TypeScript",
    p1_lang_sep: " and ",
    p1_py: "Python",
    p1_mid2: " alongside ",
    p1_tool: "pi-coding-agent",
    p1_post: ", just trying to understand computers and everything built on top of them.",
    p2_pre: "When I step away from code, my downtime is pretty simple: writing tech notes and thoughts on ",
    p2_blog: "SrP-BloG",
    p2_mid1: ", strumming the ",
    p2_guitar: "guitar",
    p2_mid2: ", clicking heads in ",
    p2_cs2: "CS2",
    p2_mid3: ", or just chilling in ",
    p2_mc: "Minecraft",
    p2_post: ".",
    p3: "Right now, I'm mostly keeping my head down to prepare for postgraduate entrance exams — tackling this next milestone while steadily building things I genuinely care about.",
  },
  works: {
    title: "Works",
    subtitle: "Open-source tools, desktop apps, personal infrastructure & side projects built along the way.",
    projects: {
      "pi-kit": {
        title: "pi-kit",
        description: "Selectable extensions, prompt templates & skills for Pi Coding Agent (@rol1n/pi-kit)",
      },
      "srp-blog": {
        title: "SrP-BloG",
        description: "Personal tech blog sharing hands-on guides across Linux, DevOps, networking & web development",
      },
      "srp-cfg": {
        title: "SrP-CFG_ForCS2",
        description: "Modular CS2 CFG suite, Windows Qt 6 desktop workbench & searchable CS2 console reference",
      },
      "sekiro-mod-manager": {
        title: "Sekiro Mod Manager",
        description: "Zero-copy NTFS mod deployment, conflict resolution & portable mod packs for Sekiro",
      },
      "imgroll": {
        title: "imgroll",
        description: "Serverless multi-category random image API & adaptive waterfall gallery on Cloudflare Workers",
      },
      "porter-workflow": {
        title: "porter-workflow",
        description: "Plan-first video localization: local/API ASR, key-free/LLM translation & FFmpeg hardsub (Python, WebUI & Skill)",
      },
      "wsbridge-mcp": {
        title: "wsbridge-mcp",
        description: "Single-binary Go MCP bridge with OAuth 2.1, os.Root sandbox & tunnel for ChatGPT, Gemini & Claude",
      },
      "md2wechat": {
        title: "md2wechat",
        description: "Format Git Markdown posts with 28 WeChat-safe themes & sync incrementally to Draft Box (@rol1n/md2wechat)",
      },
      "dotfiles": {
        title: "SrP-Dotfiles",
        description: "Cross-platform dotfiles & zero-dependency Python installer with CN mirrors for Debian, Fedora & Windows",
      },
      "herdr-sftp": {
        title: "herdr-sftp",
        description: "hc-aware SFTP/SCP right-panel mod for Herdr Desktop with drag-and-drop transfers, inline chmod & remote ops",
      },
      "agent-skills": {
        title: "agent-skills",
        description: "Agent-agnostic collection of reusable procedural SOP skills for Claude Code, Cursor, Codex & Gemini",
      },
      "20-fruit-recognition": {
        title: "20-Fruit_Recognition_System",
        description: "Deep Learning-Based 20-Fruit Classification with ResNet18 + CBAM Attention",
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
  },
};
