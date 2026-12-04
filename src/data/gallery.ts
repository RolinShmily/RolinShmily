/**
 * Life & Moments Accordion Gallery data.
 *
 * To showcase real life photographs later, drop WebP/JPG images into `assets/gallery/`
 * and update the `image`, `label`, and `note` fields below — zero component edits needed.
 */
export interface GalleryItemData {
  id: string;
  image: string;
  label: {
    zh: string;
    en: string;
  };
  caption: {
    zh: string;
    en: string;
  };
}

export const GALLERY_ITEMS: GalleryItemData[] = [
  {
    id: "pixel-card",
    image: "/assets/avatars/avatar-card.webp",
    label: { zh: "电吉他与像素设定", en: "Guitar & Pixel Art" },
    caption: { zh: "深夜拨弦与像素画风设定图", en: "Late-night chords & pixel character study" },
  },
  {
    id: "ink-sketch",
    image: "/assets/avatars/avatar-back-sketch.webp",
    label: { zh: "铅笔手稿", en: "Graphite Sketch" },
    caption: { zh: "角色设定的铅笔原稿", en: "Pencil original behind the character design" },
  },
  {
    id: "daily-setup",
    image: "/assets/works/dotfiles.webp",
    label: { zh: "双系统终端日常", en: "Windows + Linux Setup" },
    caption: { zh: "在声明式配置与终端里反复打磨手感", en: "Refining daily dotfiles across Windows & Linux" },
  },
  {
    id: "cs2-nights",
    image: "/assets/works/srp-cfg-overview-zh.webp",
    label: { zh: "CS2 配置与靶场", en: "CS2 Nights" },
    caption: { zh: "写完代码之后的精准点射时光", en: "Modular CFG tinkering & clicking heads" },
  },
  {
    id: "visual-archive",
    image: "/assets/works/imgroll.webp",
    label: { zh: "灵感图库", en: "Visual Fragments" },
    caption: { zh: "日常随手收藏的配色与构图碎片", en: "Curated textures, light & compositions" },
  },
];
