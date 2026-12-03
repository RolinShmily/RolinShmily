import { I18nDictionary } from "../types";

export const zh: I18nDictionary = {
  nav: {
    home: "首页",
    about: "关于",
    works: "作品",
    source: "源码",
    langToggle: "切换为英文",
  },
  hero: {
    terminalUser: "user@srprolin",
    terminalCmd: "whoami",
    terminalOutput: "RoL1n_SrP",
    roles: ["#DevOps", "#Gamer", "#Guitarist"],
    quote: "“如无必要，勿增实体。”",
    actions: {
      about: "关于我",
      works: "作品集",
      contact: "联系我",
    },
  },
  about: {
    title: "关于我",
    p1_pre: "👋 你好，我是 RoL1n — 一名电子信息工程在读本科生。我的主要开发环境是 ",
    p1_win: "Windows",
    p1_os_sep: " + ",
    p1_linux: "Linux",
    p1_mid1: "，始终热衷于探索开源与开放网络世界。我经常使用 ",
    p1_ts: "TypeScript",
    p1_lang_sep: " 和 ",
    p1_py: "Python",
    p1_mid2: "，并深度结合 ",
    p1_tool: "pi-coding-agent",
    p1_post: " 打造工具与项目，探索计算机与构建于其上的一切。",
    p2_pre: "闲暇之余，我的生活十分纯粹：在 ",
    p2_blog: "SrP-BloG",
    p2_mid1: " 记录技术笔记与随笔、弹弹 ",
    p2_guitar: "吉他",
    p2_mid2: "、在 ",
    p2_cs2: "CS2",
    p2_mid3: " 里精准点射，或者在 ",
    p2_mc: "Minecraft",
    p2_post: " 的方块世界里放空漫游。",
    p3: "目前我正全力备战考研 — 专注于攻克这一人生新里程碑的同时，持续稳步打造自己真正热爱的作品。",
  },
  works: {
    title: "作品集",
    subtitle: "开源工具、桌面应用、个人基础设施与折腾留下的作品合集。",
    projects: {
      "pi-kit": {
        title: "pi-kit",
        description: "面向 Pi Coding Agent、可按需加载的扩展、提示词模板与技能合集 (@rol1n/pi-kit)",
      },
      "srp-blog": {
        title: "SrP-BloG",
        description: "记录 Linux、DevOps、网络工程与 Web 开发实战指南的个人技术博客",
      },
      "srp-cfg": {
        title: "SrP-CFG_ForCS2",
        description: "模块化 CS2 配置套件、Windows Qt 6 桌面工作台与可检索的 CS2 控制台指令中心",
      },
      "sekiro-mod-manager": {
        title: "Sekiro Mod Manager",
        description: "基于 NTFS 零拷贝硬链接的只狼 Mod 部署、冲突解决与便携式整合包管理器",
      },
      "imgroll": {
        title: "imgroll",
        description: "基于 Cloudflare Workers 的无服务器多分类随机图片 API 与自适应瀑布流画廊",
      },
      "porter-workflow": {
        title: "porter-workflow",
        description: "计划优先的视频本地化：离线/API ASR、免 Key/LLM 翻译与 FFmpeg 硬字幕（Python API / WebUI / Agent Skill）",
      },
      "wsbridge-mcp": {
        title: "wsbridge-mcp",
        description: "单二进制 Go 本地工作区 MCP 桥接，内置 OAuth 2.1、os.Root 沙盒与托管隧道，接入 ChatGPT / Gemini / Claude",
      },
      "md2wechat": {
        title: "md2wechat",
        description: "将 Git Markdown 博客文章按 28 套微信安全主题排版，并增量同步至微信公众号草稿箱 (@rol1n/md2wechat)",
      },
      "dotfiles": {
        title: "SrP-Dotfiles",
        description: "跨平台 dotfiles 与零依赖 Python 一键安装配置工具，支持 Debian / Fedora / Windows 与镜像加速",
      },
      "herdr-sftp": {
        title: "herdr-sftp",
        description: "面向 Herdr Desktop 的 hc 感知右侧 SFTP/SCP 面板模组，支持拖拽传输、内联 chmod 与远端文件管理",
      },
      "agent-skills": {
        title: "agent-skills",
        description: "面向 Claude Code、Cursor、Codex 与 Gemini 等智能体的跨平台通用技能（SOP）合集",
      },
      "20-fruit-recognition": {
        title: "20-Fruit_Recognition_System",
        description: "基于 ResNet18 与 CBAM 注意力机制的深度学习 20 类水果识别系统",
      },
    },
  },
  socials: {
    wechat: "微信",
    github: "GitHub",
    steam: "Steam",
    douyin: "抖音",
    bilibili: "哔哩哔哩",
    x: "X",
    afdian: "爱发电",
    xiaoheihe: "小黑盒",
  },
  wechat: {
    scanHint: "微信扫一扫",
  },
  footer: {
    copyright: "版权所有 © 2024-2026 RoL1n_SrP",
    source: "源码",
  },
};
