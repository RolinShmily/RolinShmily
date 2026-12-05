import { SocialLink } from "../types";

/**
 * Full social link roster.
 *
 * To hide a platform, set `hidden: true` on its entry. All of its resources
 * (sprite symbol in SvgSprite.tsx, `.social-<id>` styles in index.css,
 * `t.socials.<id>` translations) stay in place, so re-enabling is a one-flag flip.
 *
 * Currently hidden: x.
 */
const ALL_SOCIAL_LINKS: SocialLink[] = [
  {
    id: "github",
    label: "GitHub",
    url: "https://github.com/RolinShmily",
    iconType: "symbol",
    iconHref: "#icon-github",
    ariaLabel: "GitHub: RolinShmily",
  },
  {
    id: "steam",
    label: "Steam",
    url: "https://steamcommunity.com/profiles/76561199516828933/",
    iconType: "symbol",
    iconHref: "#icon-steam",
    ariaLabel: "Steam: RoL1n",
  },
  {
    id: "bilibili",
    label: "Bilibili",
    url: "https://space.bilibili.com/422744280",
    iconType: "symbol",
    iconHref: "#icon-bilibili",
    ariaLabel: "Bilibili: RoL1n_SrP",
  },
  {
    id: "douyin",
    label: "DouYin",
    url: "https://www.douyin.com/user/MS4wLjABAAAAo7eM2TrNX4lzekpyIIorhn-fs4GzMpkY7OUQzzGjjXup0nMk6PGqNqHFa4FnY2O_",
    iconType: "symbol",
    iconHref: "#icon-douyin",
    ariaLabel: "DouYin",
  },
  {
    id: "x",
    label: "X",
    url: "https://x.com/SrP9601",
    iconType: "symbol",
    iconHref: "#icon-x",
    ariaLabel: "X (Twitter): @SrP9601",
    hidden: true,
  },
  {
    id: "xiaoheihe",
    label: "Heybox",
    url: "https://www.xiaoheihe.cn/app/user/profile/58982380",
    iconType: "symbol",
    iconHref: "#icon-xiaoheihe",
    ariaLabel: "Xiaoheihe: RoL1n",
  },
  {
    id: "wechat",
    label: "WeChat",
    action: "wechat",
    iconType: "symbol",
    iconHref: "#icon-wechat",
    ariaLabel: "Open WeChat Official Account QR code",
  },
  {
    id: "afdian",
    label: "Afdian",
    url: "https://afdian.com/a/srprolin",
    iconType: "symbol",
    iconHref: "#icon-afdian",
    ariaLabel: "Afdian: srprolin",
  },
];

/** Visible social links, consumed by Hero and Footer. */
export const SOCIAL_LINKS: SocialLink[] = ALL_SOCIAL_LINKS.filter((link) => !link.hidden);

export interface SocialBrand {
  /** Primary brand colour, used for icon chips and pill tinting. */
  color: string;
  /** Diagonal gradient for the glass plate behind the glyph. */
  gradient: string;
  /** Low-alpha halo matching the brand colour. */
  glow: string;
}

/**
 * Per-platform brand treatment. Glass plates keep the site's dark language,
 * but each glyph sits on its own platform colour so the row reads at a glance.
 */
export const SOCIAL_BRANDS: Record<string, SocialBrand> = {
  github: {
    color: "#8b949e",
    gradient: "linear-gradient(135deg, #4b4f58, #17181c)",
    glow: "rgba(139, 148, 158, 0.32)",
  },
  steam: {
    color: "#66c0f4",
    gradient: "linear-gradient(135deg, #2a475e, #1b2838)",
    glow: "rgba(102, 192, 244, 0.34)",
  },
  bilibili: {
    color: "#fb7299",
    gradient: "linear-gradient(135deg, #fb7299, #c94b75)",
    glow: "rgba(251, 114, 153, 0.34)",
  },
  douyin: {
    color: "#25f4ee",
    gradient: "linear-gradient(135deg, #25f4ee, #fe2c55)",
    glow: "rgba(254, 44, 85, 0.32)",
  },
  x: {
    color: "#e7e9ea",
    gradient: "linear-gradient(135deg, #35383d, #0f1419)",
    glow: "rgba(231, 233, 234, 0.26)",
  },
  xiaoheihe: {
    color: "#ffffff",
    gradient: "linear-gradient(135deg, #ffffff, #d4d4d8)",
    glow: "rgba(255, 255, 255, 0.3)",
  },
  wechat: {
    color: "#07c160",
    gradient: "linear-gradient(135deg, #22d27a, #059a4c)",
    glow: "rgba(7, 193, 96, 0.34)",
  },
  afdian: {
    color: "#a98bff",
    gradient: "linear-gradient(135deg, #a98bff, #6b4bc4)",
    glow: "rgba(148, 108, 230, 0.34)",
  },
};

export const socialBrand = (id: string): SocialBrand =>
  SOCIAL_BRANDS[id] ?? {
    color: "#f4f4f5",
    gradient: "linear-gradient(135deg, #f4f4f5, #52525b)",
    glow: "rgba(244, 244, 245, 0.3)",
  };
